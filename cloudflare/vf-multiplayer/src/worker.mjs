import { DurableObject } from "cloudflare:workers";
import wasmModule from "./vf_mp_server.wasm";

const MAX_INCOMING_BYTES = 128;
const MAX_AUTH_BODY_BYTES = 4096;
const IDLE_ALARM_MS = 120_000;
const SHORT_ALARM_MS = 3_600;
const PERSIST_MIN_INTERVAL_MS = 8_000;
const MAX_CONNS_PER_IP = 3;
const MAX_VIOLATIONS_PER_CONN = 12;
const OP_JOIN = 0x01;
const OP_HOST_ACTION = 0x08;
const OP_ERROR = 0x88;
const OP_KICKED = 0x8C;
const OP_BANNED = 0x8D;
const BAN_REASON_FLOOD = 5;
const FLOOD_BAN_MIN = 30;
const ROOM_CODE_RE = /^[A-Z0-9][A-Z0-9_-]{1,15}$/;
const CLIENT_ID_RE = /^[A-Za-z0-9_-]{6,48}$/;
const USERNAME_RE = /^[A-Za-z0-9_-]{3,16}$/;
const FRIEND_CODE_RE = /^VF-[A-Z0-9]{6}$/;
const GLOBAL_BANS_DO_NAME = "__GLOBAL_BANS__";
const AUTH_STORE_DO_NAME = "__AUTH_STORE__";
const FIREBASE_JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const CF_SESSION_TTL_SEC = 6 * 3600; // 6 hours

const TARGET_BROADCAST = 0;
const TARGET_UNICAST = 1;
const TARGET_EXCEPT = 2;

// Lightweight per-isolate HTTP rate limiter (protects DO & Free Tier quota from floods)
const EDGE_RL_WINDOW_MS = 30_000;
const EDGE_RL_MAX_REQ = 45;
const _edgeRateMap = new Map();

// Edge negative cache for clean ban checks (30s TTL cuts __GLOBAL_BANS__ DO calls by ~80%)
const CLEAN_BAN_CACHE_MS = 30_000;
const _cleanBanCache = new Map();

// Cached Google JWKS keys (1-hour TTL per isolate for <1ms RS256 verification)
let _jwksCache = { keys: new Map(), expiresAt: 0 };
let _hmacKeyCache = { secret: "", key: null };

function checkEdgeRateLimit(ipKey) {
  if (!ipKey) return true;
  const now = Date.now();
  if (_edgeRateMap.size > 2048) _edgeRateMap.clear();
  const rec = _edgeRateMap.get(ipKey);
  if (!rec || now >= rec.resetAt) {
    _edgeRateMap.set(ipKey, { count: 1, resetAt: now + EDGE_RL_WINDOW_MS });
    return true;
  }
  rec.count++;
  return rec.count <= EDGE_RL_MAX_REQ;
}

function getCleanBanCached(ipHash, cid) {
  const key = `${ipHash}|${cid}`;
  const exp = _cleanBanCache.get(key);
  if (exp && Date.now() < exp) return true;
  if (exp) _cleanBanCache.delete(key);
  return false;
}

function markCleanBanCached(ipHash, cid) {
  if (_cleanBanCache.size > 2048) _cleanBanCache.clear();
  _cleanBanCache.set(`${ipHash}|${cid}`, Date.now() + CLEAN_BAN_CACHE_MS);
}

function invalidateCleanBanCache(ipHash, cid) {
  _cleanBanCache.delete(`${ipHash}|${cid}`);
  if (ipHash) _cleanBanCache.delete(`${ipHash}|`);
}

async function sha256Hex16(input) {
  if (!input) return "";
  const data = new TextEncoder().encode(`vf-mp-v75:${input}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  const arr = new Uint8Array(hash);
  let out = "";
  for (let i = 0; i < 8; i++) out += arr[i].toString(16).padStart(2, "0");
  return out;
}

function b64UrlEncode(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64UrlDecode(str) {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function getHmacKey(secret) {
  if (!secret || secret.length < 16) return null;
  if (_hmacKeyCache.secret === secret && _hmacKeyCache.key) return _hmacKeyCache.key;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
  _hmacKeyCache = { secret, key };
  return key;
}

async function signCfSessionToken(payloadObj, secret) {
  const key = await getHmacKey(secret);
  if (!key) return "";
  const payloadBytes = new TextEncoder().encode(JSON.stringify(payloadObj));
  const payloadB64 = b64UrlEncode(payloadBytes);
  const sigBuf = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadB64));
  const sigB64 = b64UrlEncode(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
}

async function verifyCfSessionToken(token, secret) {
  if (!token || typeof token !== "string" || token.length > 512) return null;
  const key = await getHmacKey(secret);
  if (!key) return null;
  const dot = token.indexOf(".");
  if (dot <= 0 || dot >= token.length - 1) return null;
  const payloadB64 = token.slice(0, dot);
  const sigB64 = token.slice(dot + 1);
  try {
    const sigBytes = b64UrlDecode(sigB64);
    const valid = await crypto.subtle.verify("HMAC", key, sigBytes, new TextEncoder().encode(payloadB64));
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(b64UrlDecode(payloadB64)));
    if (!payload || typeof payload.exp !== "number" || payload.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

async function getFirebasePublicKey(kid) {
  const now = Date.now();
  if (_jwksCache.expiresAt > now && _jwksCache.keys.has(kid)) {
    return _jwksCache.keys.get(kid);
  }
  const res = await fetch(FIREBASE_JWKS_URL, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!res.ok) return null;
  const data = await res.json();
  const list = Array.isArray(data && data.keys) ? data.keys : [];
  const nextMap = new Map();
  for (const jwk of list) {
    if (!jwk || !jwk.kid || jwk.kty !== "RSA") continue;
    try {
      const cryptoKey = await crypto.subtle.importKey(
        "jwk",
        jwk,
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        false,
        ["verify"]
      );
      nextMap.set(jwk.kid, cryptoKey);
    } catch { /* skip malformed jwk */ }
  }
  _jwksCache = { keys: nextMap, expiresAt: now + 3_600_000 };
  return nextMap.get(kid) || null;
}

async function verifyFirebaseIdToken(idToken, projectId) {
  if (!idToken || typeof idToken !== "string" || idToken.length > 3500 || !projectId) {
    return { ok: false, error: "invalid_token" };
  }
  const parts = idToken.split(".");
  if (parts.length !== 3) return { ok: false, error: "invalid_token" };
  try {
    const header = JSON.parse(new TextDecoder().decode(b64UrlDecode(parts[0])));
    const payload = JSON.parse(new TextDecoder().decode(b64UrlDecode(parts[1])));
    if (!header || header.alg !== "RS256" || typeof header.kid !== "string") {
      return { ok: false, error: "invalid_header" };
    }
    const nowSec = Math.floor(Date.now() / 1000);
    const expectedIss = `https://securetoken.google.com/${projectId}`;
    if (payload.aud !== projectId || payload.iss !== expectedIss) {
      return { ok: false, error: "invalid_audience" };
    }
    if (typeof payload.exp !== "number" || payload.exp <= nowSec - 15) {
      return { ok: false, error: "token_expired" };
    }
    if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) {
      return { ok: false, error: "invalid_iat" };
    }
    if (typeof payload.sub !== "string" || payload.sub.length < 4 || payload.sub.length > 128) {
      return { ok: false, error: "invalid_sub" };
    }

    const pubKey = await getFirebasePublicKey(header.kid);
    if (!pubKey) return { ok: false, error: "unknown_key" };
    const signedData = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const sigBytes = b64UrlDecode(parts[2]);
    const validSig = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", pubKey, sigBytes, signedData);
    if (!validSig) return { ok: false, error: "bad_signature" };

    if (payload.email_verified !== true) {
      return { ok: false, error: "email_not_verified" };
    }
    return {
      ok: true,
      uid: payload.sub,
      email: typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "",
      name: typeof payload.name === "string" ? payload.name.trim() : ""
    };
  } catch {
    return { ok: false, error: "invalid_token" };
  }
}

function isElevatedEmail(email, env) {
  if (!email || !env || !env.ADMIN_EMAILS) return false;
  const target = String(email).trim().toLowerCase();
  if (!target) return false;
  const allowed = String(env.ADMIN_EMAILS)
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(target);
}

function sanitizeClientId(raw) {
  const s = String(raw || "").trim();
  return CLIENT_ID_RE.test(s) ? s : "";
}

function isAllowedOrigin(origin, env) {
  if (!origin || typeof origin !== "string" || origin.length > 160) return false;
  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  if (parsed.username || parsed.password) return false;
  if (parsed.pathname !== "/" || parsed.search || parsed.hash) return false;

  const normalized = parsed.origin;
  const allowedList = String(env.ALLOWED_ORIGINS || "https://juego-de-guerra.vercel.app")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.startsWith("https://"));
  if (allowedList.includes(normalized)) return true;
  if (/^juego-de-guerra(-[a-z0-9-]+)?\.vercel\.app$/i.test(parsed.hostname) && !parsed.port) {
    return true;
  }
  if (env.ALLOW_LOCAL_ORIGIN === "true" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) {
    return true;
  }
  return false;
}

function getSecurityHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowedList = String(env.ALLOWED_ORIGINS || "https://juego-de-guerra.vercel.app")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.startsWith("https://"));
  const allowOrigin = isAllowedOrigin(origin, env)
    ? origin
    : (allowedList[0] || "https://juego-de-guerra.vercel.app");
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
    "Cache-Control": "no-store"
  };
}

function sanitizeRoomCode(raw) {
  const code = String(raw || "PUBLIC-1").toUpperCase().trim();
  if (code.startsWith("_")) return null;
  return ROOM_CODE_RE.test(code) ? code : null;
}

function encodeBanFrame(reasonCode, durationMin) {
  const dur = Math.max(1, Math.min(65535, Number(durationMin) || 1440));
  const frame = new Uint8Array(4);
  frame[0] = OP_BANNED;
  frame[1] = (Number(reasonCode) || 1) & 0xff;
  frame[2] = dur & 0xff;
  frame[3] = (dur >>> 8) & 0xff;
  return frame;
}

function makeFriendCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rnd = new Uint8Array(6);
  crypto.getRandomValues(rnd);
  let out = "VF-";
  for (let i = 0; i < 6; i++) out += chars[rnd[i] % chars.length];
  return out;
}

export class MatchRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx = ctx;
    this.env = env;
    this.wasm = null;
    this.mem = null;
    this.inPtr = 0;
    this.outPtr = 0;
    this.statePtr = 0;
    this.dirty = false;
    this._lastPersistMs = 0;
    this._alarmAtMs = 0;
    this._violations = new Map();

    this.ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS room_meta (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          mode INTEGER NOT NULL DEFAULT 1,
          map_id INTEGER NOT NULL DEFAULT 0,
          state_blob BLOB,
          updated_at INTEGER NOT NULL DEFAULT 0
        )
      `);
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS banned_clients (
          ban_key TEXT PRIMARY KEY,
          reason INTEGER NOT NULL DEFAULT 1,
          expires_at INTEGER NOT NULL,
          created_at INTEGER NOT NULL
        )
      `);
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS user_profiles (
          uid TEXT PRIMARY KEY,
          username TEXT NOT NULL,
          friend_code TEXT NOT NULL,
          email_hash TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `);
      this._initWasm();
      const row = this.ctx.storage.sql
        .exec("SELECT mode, map_id, state_blob FROM room_meta WHERE id = 1")
        .toArray()[0];
      const now = Date.now() >>> 0;
      if (row && row.state_blob && row.state_blob.byteLength > 0) {
        const blob = new Uint8Array(row.state_blob);
        new Uint8Array(this.mem.buffer, this.statePtr, blob.byteLength).set(blob);
        const ok = this.wasm.mp_import_state(blob.byteLength, now);
        if (!ok) {
          this.wasm.mp_init_room(row.mode ?? 1, row.map_id ?? 0, now);
        }
      } else {
        this.wasm.mp_init_room(1, 0, now);
      }
      this._pruneGhosts(now);
    });
  }

  _initWasm() {
    if (this.wasm) return;
    const inst = new WebAssembly.Instance(wasmModule, {});
    this.wasm = inst.exports;
    this.mem = this.wasm.memory;
    this.inPtr = this.wasm.mp_get_in_buf_ptr();
    this.outPtr = this.wasm.mp_get_out_buf_ptr();
    this.statePtr = this.wasm.mp_get_state_buf_ptr();
  }

  _getRoomInfo() {
    const packed = this.wasm.mp_get_room_info() >>> 0;
    return {
      modeNum: packed & 0xff,
      mapId: (packed >>> 8) & 0xff,
      phase: (packed >>> 16) & 0xff,
      round: (packed >>> 24) & 0xff
    };
  }

  _upsertProfile(uid, usernameRaw, friendCodeRaw, emailHash) {
    const existing = this.ctx.storage.sql
      .exec("SELECT uid, username, friend_code FROM user_profiles WHERE uid = ?", uid)
      .toArray()[0];
    const cleanName = String(usernameRaw || "").trim().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 16);
    const username = USERNAME_RE.test(cleanName)
      ? cleanName
      : (existing ? existing.username : `Op${uid.slice(0, 5)}`);
    const friendCode = existing
      ? existing.friend_code
      : (FRIEND_CODE_RE.test(friendCodeRaw || "") ? friendCodeRaw : makeFriendCode());
    const nowMs = Date.now();
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO user_profiles (uid, username, friend_code, email_hash, updated_at) VALUES (?, ?, ?, ?, ?)",
      uid,
      username,
      friendCode,
      emailHash || "",
      nowMs
    );
    return { uid, username, friendCode, updatedAt: nowMs };
  }

  _checkLocalBan(ipHash, cid) {
    const nowMs = Date.now();
    const keys = [];
    if (ipHash) keys.push(`ip:${ipHash}`);
    if (cid) keys.push(`cid:${cid}`);
    for (const k of keys) {
      const row = this.ctx.storage.sql
        .exec("SELECT reason, expires_at FROM banned_clients WHERE ban_key = ?", k)
        .toArray()[0];
      if (!row) continue;
      if (Number(row.expires_at) > nowMs) {
        const remainingMin = Math.max(1, Math.ceil((Number(row.expires_at) - nowMs) / 60_000));
        return {
          banned: true,
          reason: Number(row.reason) || 1,
          expiresAt: Number(row.expires_at),
          remainingMin
        };
      }
      this.ctx.storage.sql.exec("DELETE FROM banned_clients WHERE ban_key = ?", k);
    }
    return { banned: false };
  }

  _recordLocalBan(ipHash, cid, reason, durationMin) {
    const nowMs = Date.now();
    const durMin = Math.max(1, Math.min(43_200, Number(durationMin) || 1440));
    const expiresAt = nowMs + durMin * 60_000;
    invalidateCleanBanCache(ipHash, cid);
    if (ipHash) {
      this.ctx.storage.sql.exec(
        "INSERT OR REPLACE INTO banned_clients (ban_key, reason, expires_at, created_at) VALUES (?, ?, ?, ?)",
        `ip:${ipHash}`,
        Number(reason) || 1,
        expiresAt,
        nowMs
      );
    }
    if (cid) {
      this.ctx.storage.sql.exec(
        "INSERT OR REPLACE INTO banned_clients (ban_key, reason, expires_at, created_at) VALUES (?, ?, ?, ?)",
        `cid:${cid}`,
        Number(reason) || 1,
        expiresAt,
        nowMs
      );
    }
    return { banned: true, reason: Number(reason) || 1, expiresAt, remainingMin: durMin };
  }

  _recordGlobalBanAsync(ipHash, cid, reason, durationMin) {
    if (!ipHash && !cid) return;
    this._recordLocalBan(ipHash, cid, reason, durationMin);
    try {
      const globalStub = this.env.MATCH_ROOMS.getByName(GLOBAL_BANS_DO_NAME);
      const qs = new URLSearchParams({
        ipHash: ipHash || "",
        cid: cid || "",
        reason: String(reason || 1),
        durationMin: String(durationMin || 1440)
      });
      this.ctx.waitUntil(
        globalStub.fetch(`https://internal/__bans/add?${qs.toString()}`, { method: "POST" }).catch(() => {})
      );
    } catch {
      // Local SQLite ban is already persisted.
    }
  }

  _pruneGhosts(now = Date.now() >>> 0) {
    const sockets = this.ctx.getWebSockets();
    let liveMask = 0;
    for (const ws of sockets) {
      let att;
      try { att = ws.deserializeAttachment(); } catch { continue; }
      const pid = att && typeof att.pid === "number" ? att.pid : -1;
      if (pid >= 0 && pid < 32) {
        liveMask |= (1 << pid);
      }
    }
    const outLen = this.wasm.mp_prune_slots(liveMask >>> 0, now);
    if (outLen > 0) {
      this._dispatchOut(outLen, 255);
      this.dirty = true;
    }
    return sockets.length;
  }

  _persistState(force = false) {
    if (!this.dirty || !this.wasm) return;
    const nowMs = Date.now();
    if (!force && (nowMs - this._lastPersistMs) < PERSIST_MIN_INTERVAL_MS) return;
    const len = this.wasm.mp_export_state();
    if (len <= 0) return;
    const info = this._getRoomInfo();
    const copy = new Uint8Array(this.mem.buffer, this.statePtr, len).slice();
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO room_meta (id, mode, map_id, state_blob, updated_at) VALUES (1, ?, ?, ?, ?)",
      info.modeNum,
      info.mapId,
      copy,
      nowMs
    );
    this._lastPersistMs = nowMs;
    this.dirty = false;
  }

  async _scheduleNextAlarm() {
    const nowMs = Date.now();
    const shortNeeded = this.wasm && this.wasm.mp_needs_short_alarm() === 1;
    const target = nowMs + (shortNeeded ? SHORT_ALARM_MS : IDLE_ALARM_MS);
    if (!this._alarmAtMs || target < this._alarmAtMs - 250 || nowMs >= this._alarmAtMs) {
      this._alarmAtMs = target;
      await this.ctx.storage.setAlarm(target);
    }
  }

  _dispatchOut(outLen, senderPid = 255) {
    if (outLen <= 0) return false;
    let senderErrored = false;
    const outView = new Uint8Array(this.mem.buffer, this.outPtr, outLen);
    const sockets = this.ctx.getWebSockets();
    let off = 0;
    while (off + 4 <= outLen) {
      const targetMode = outView[off];
      const targetPid = outView[off + 1];
      const payloadLen = outView[off + 2] | (outView[off + 3] << 8);
      off += 4;
      if (off + payloadLen > outLen) break;
      const frame = outView.slice(off, off + payloadLen);
      off += payloadLen;

      if (targetMode === TARGET_UNICAST && targetPid === senderPid && frame.length >= 2 && frame[0] === OP_ERROR) {
        senderErrored = true;
      }

      for (const ws of sockets) {
        let att;
        try { att = ws.deserializeAttachment(); } catch { continue; }
        const pid = att ? att.pid : -1;
        if (pid < 0) continue;
        if (targetMode === TARGET_UNICAST && pid !== targetPid) continue;
        if (targetMode === TARGET_EXCEPT && pid === senderPid) continue;
        try {
          ws.send(frame);
          if (targetMode === TARGET_UNICAST && frame.length >= 2 && frame[0] === OP_KICKED) {
            ws.close(4001, "Kicked by host");
          } else if (targetMode === TARGET_UNICAST && frame.length >= 4 && frame[0] === OP_BANNED) {
            const reason = frame[1];
            const durMin = frame[2] | (frame[3] << 8);
            this._recordGlobalBanAsync(att.ipHash || "", att.cid || "", reason, durMin);
            console.warn(JSON.stringify({
              event: "anticheat_ban",
              pid,
              reason,
              durationMin: durMin,
              ipHash: att.ipHash || ""
            }));
            this._violations.delete(pid);
            ws.close(4003, "Banned by Anti-Cheat");
          }
        } catch {
          // Socket already closed; runtime will fire webSocketClose.
        }
      }
    }
    return senderErrored;
  }

  async fetch(request) {
    const url = new URL(request.url);

    // Internal-only DO endpoints (invoked exclusively via DO stub from Worker)
    if (url.hostname === "internal") {
      if (url.pathname.startsWith("/__bans/")) {
        const ipHash = (url.searchParams.get("ipHash") || "").slice(0, 32);
        const cid = sanitizeClientId(url.searchParams.get("cid") || "");
        if (url.pathname === "/__bans/check") {
          return Response.json(this._checkLocalBan(ipHash, cid));
        }
        if (url.pathname === "/__bans/add" && request.method === "POST") {
          const reason = Number(url.searchParams.get("reason") || 1);
          const durationMin = Number(url.searchParams.get("durationMin") || 1440);
          const rec = this._recordLocalBan(ipHash, cid, reason, durationMin);
          return Response.json({ ok: true, ...rec });
        }
      }
      if (url.pathname === "/__auth/profile" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        if (!body || typeof body.uid !== "string" || body.uid.length < 4) {
          return Response.json({ ok: false }, { status: 400 });
        }
        const profile = this._upsertProfile(
          body.uid.slice(0, 128),
          body.username || "",
          body.friendCode || "",
          body.emailHash || ""
        );
        return Response.json({ ok: true, profile });
      }
      return new Response("Not found", { status: 404 });
    }

    const now = Date.now() >>> 0;
    this._pruneGhosts(now);

    if (url.pathname.startsWith("/rooms/")) {
      const info = this._getRoomInfo();
      return Response.json({
        ok: true,
        players: this.wasm.mp_player_count(),
        spectators: this.wasm.mp_spectator_count(),
        maxPlayers: Number(this.env.MAX_PLAYERS_PER_ROOM || 8),
        maxSpectators: 8,
        mode: info.modeNum === 0 ? "ffa" : "tdm",
        mapId: info.mapId,
        phase: info.phase,
        round: info.round,
        tickRateHz: Number(this.env.TICK_RATE_HZ || 15),
        hibernation: true
      });
    }

    const upgrade = request.headers.get("Upgrade");
    if (!upgrade || upgrade.toLowerCase() !== "websocket") {
      return new Response("Expected WebSocket Upgrade", { status: 426 });
    }

    const origin = request.headers.get("Origin") || "";
    if (!isAllowedOrigin(origin, this.env)) {
      return new Response("Forbidden origin", { status: 403 });
    }

    const clientIp = (request.headers.get("CF-Connecting-IP") || "").slice(0, 64);
    const ipHash = await sha256Hex16(clientIp);
    const cid = sanitizeClientId(url.searchParams.get("cid") || "");

    const localBan = this._checkLocalBan(ipHash, cid);
    if (localBan.banned) {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      server.accept();
      try { server.send(encodeBanFrame(localBan.reason, localBan.remainingMin)); } catch { /* ignore */ }
      server.close(4003, "Banned by Anti-Cheat");
      return new Response(null, { status: 101, webSocket: client });
    }

    if (ipHash) {
      let sameIpCount = 0;
      for (const ws of this.ctx.getWebSockets()) {
        try {
          const att = ws.deserializeAttachment();
          if (att && att.ipHash === ipHash) sameIpCount++;
        } catch { /* ignore */ }
      }
      if (sameIpCount >= MAX_CONNS_PER_IP) {
        return new Response("Too many connections from this IP", { status: 429 });
      }
    }

    // Verify optional Cloudflare-signed session token for server-authoritative crown badge
    const tokenParam = url.searchParams.get("token") || "";
    let isElevated = false;
    if (tokenParam && this.env.SESSION_SIGNING_SECRET) {
      const verified = await verifyCfSessionToken(tokenParam, this.env.SESSION_SIGNING_SECRET);
      if (verified && verified.r === 1) {
        isElevated = true;
      }
    }

    const modeParam = url.searchParams.get("mode") === "ffa" ? 0 : 1;
    const mapParam = Math.max(0, Math.min(10, Number(url.searchParams.get("map") || 0) | 0));
    const isSpectator = url.searchParams.get("spectate") === "1" ? 1 : 0;

    if (this.wasm.mp_player_count() === 0 && !isSpectator) {
      this.wasm.mp_init_room(modeParam, mapParam, now);
    }

    const pid = this.wasm.mp_connect_slot(isSpectator, now);
    if (pid < 0) {
      return new Response(isSpectator ? "Spectator slots full" : "Room full", { status: 429 });
    }
    if (isElevated && typeof this.wasm.mp_set_slot_admin === "function") {
      this.wasm.mp_set_slot_admin(pid, 1);
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    this.ctx.acceptWebSocket(server, [isSpectator ? `s:${pid}` : `p:${pid}`]);
    server.serializeAttachment({
      pid,
      isSpectator: Boolean(isSpectator),
      isAdmin: isElevated,
      joined: false,
      ipHash,
      cid,
      joinedAt: Date.now()
    });
    this._violations.delete(pid);
    this.dirty = true;
    this._persistState(true);
    await this._scheduleNextAlarm();

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    if (typeof message === "string") {
      ws.close(1003, "Binary frames only");
      return;
    }
    const bytes = message instanceof ArrayBuffer
      ? new Uint8Array(message)
      : new Uint8Array(message.buffer || message);

    if (bytes.byteLength === 0 || bytes.byteLength > MAX_INCOMING_BYTES) {
      ws.close(1009, "Invalid payload size");
      return;
    }

    const att = ws.deserializeAttachment();
    if (!att || typeof att.pid !== "number") {
      ws.close(1008, "Missing session attachment");
      return;
    }

    const op = bytes[0];
    if (!att.joined && op !== OP_JOIN) {
      const v = (this._violations.get(att.pid) || 0) + 2;
      this._violations.set(att.pid, v);
      if (v >= 6) {
        await this.webSocketClose(ws, 1008, "Must join before sending packets");
      }
      return;
    }
    if (!att.joined && op === OP_JOIN) {
      att.joined = true;
      ws.serializeAttachment(att);
    }

    const now = Date.now() >>> 0;
    const infoBefore = this._getRoomInfo();
    new Uint8Array(this.mem.buffer, this.inPtr, bytes.byteLength).set(bytes);
    const outLen = this.wasm.mp_handle_message(att.pid, bytes.byteLength, now);
    const hadError = this._dispatchOut(outLen, att.pid);
    if (hadError) {
      const v = (this._violations.get(att.pid) || 0) + 1;
      this._violations.set(att.pid, v);
      if (v >= MAX_VIOLATIONS_PER_CONN) {
        this._recordGlobalBanAsync(att.ipHash || "", att.cid || "", BAN_REASON_FLOOD, FLOOD_BAN_MIN);
        console.warn(JSON.stringify({
          event: "anticheat_flood_ban",
          pid: att.pid,
          ipHash: att.ipHash || "",
          durationMin: FLOOD_BAN_MIN
        }));
        try { ws.send(encodeBanFrame(BAN_REASON_FLOOD, FLOOD_BAN_MIN)); } catch { /* ignore */ }
        await this.webSocketClose(ws, 4003, "Banned: Flood / Abuse");
        return;
      }
    }

    const tickLen = this.wasm.mp_tick(now);
    if (tickLen > 0) {
      this._dispatchOut(tickLen, 255);
    }
    const infoAfter = this._getRoomInfo();
    this.dirty = true;
    // Free-Tier optimization: only force immediate SQLite write on structural state transitions
    const forcePersist = op === OP_JOIN || op === OP_HOST_ACTION
      || infoAfter.phase !== infoBefore.phase
      || infoAfter.round !== infoBefore.round;
    this._persistState(forcePersist);
    if (this.wasm.mp_needs_short_alarm() === 1) {
      await this._scheduleNextAlarm();
    }
  }

  async webSocketClose(ws, code = 1000, reason = "Closed") {
    let att = null;
    try { att = ws.deserializeAttachment(); } catch { /* ignore */ }
    const pid = att && typeof att.pid === "number" ? att.pid : -1;
    if (pid >= 0) {
      this._violations.delete(pid);
      const outLen = this.wasm.mp_player_disconnect(pid, Date.now() >>> 0);
      this._dispatchOut(outLen, pid);
      this.dirty = true;
      this._persistState(true);
    }
    try { ws.close(code, reason); } catch { /* ignore */ }
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }

  async alarm() {
    this._alarmAtMs = 0;
    const now = Date.now() >>> 0;
    const liveSockets = this._pruneGhosts(now);
    if (liveSockets === 0) {
      this.wasm.mp_init_room(1, 0, now);
      this.ctx.storage.sql.exec("DELETE FROM room_meta WHERE id = 1");
      this.ctx.storage.sql.exec("DELETE FROM banned_clients WHERE expires_at <= ?", Date.now());
      this._violations.clear();
      this.dirty = false;
    } else {
      const tickLen = this.wasm.mp_tick(now);
      if (tickLen > 0) {
        this._dispatchOut(tickLen, 255);
        this.dirty = true;
      }
      this._persistState(true);
      await this._scheduleNextAlarm();
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const headers = getSecurityHeaders(request, env);

    if (url.protocol !== "https:") {
      if ((request.headers.get("Upgrade") || "").toLowerCase() === "websocket") {
        return new Response("HTTPS/WSS required", { status: 403, headers });
      }
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (url.pathname.length > 96 || url.search.length > 512) {
      return Response.json({ ok: false, error: "Request URI too large" }, { status: 414, headers });
    }

    const clientIp = (request.headers.get("CF-Connecting-IP") || "").slice(0, 64);
    if (clientIp && !checkEdgeRateLimit(clientIp)) {
      return Response.json(
        { ok: false, error: "Too many requests" },
        { status: 429, headers: { ...headers, "Retry-After": "15" } }
      );
    }

    // Verified Session & Cloudflare Profile Migration Endpoint (POST /auth/session)
    if (url.pathname === "/auth/session") {
      if (request.method !== "POST") {
        return Response.json(
          { ok: false, error: "Method not allowed" },
          { status: 405, headers: { ...headers, Allow: "POST, OPTIONS" } }
        );
      }
      const origin = request.headers.get("Origin") || "";
      if (!isAllowedOrigin(origin, env)) {
        return Response.json({ ok: false, error: "Forbidden origin" }, { status: 403, headers });
      }
      const rawBody = await request.text();
      if (!rawBody || rawBody.length > MAX_AUTH_BODY_BYTES) {
        return Response.json({ ok: false, error: "Invalid payload" }, { status: 400, headers });
      }
      let body;
      try { body = JSON.parse(rawBody); } catch {
        return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400, headers });
      }

      const projectId = String(env.FIREBASE_PROJECT_ID || "").trim();
      const verified = await verifyFirebaseIdToken(body.idToken, projectId);
      if (!verified.ok) {
        const st = verified.error === "email_not_verified" ? 403 : 401;
        return Response.json({ ok: false, error: verified.error }, { status: st, headers });
      }

      const emailHash = await sha256Hex16(verified.email);
      const authStub = env.MATCH_ROOMS.getByName(AUTH_STORE_DO_NAME);
      let profile = null;
      try {
        const pRes = await authStub.fetch("https://internal/__auth/profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uid: verified.uid,
            username: body.username || verified.name || "",
            friendCode: body.friendCode || "",
            emailHash
          })
        });
        if (pRes.ok) {
          const pd = await pRes.json();
          if (pd && pd.ok) profile = pd.profile;
        }
      } catch { /* non-fatal */ }

      const elevated = isElevatedEmail(verified.email, env);
      const expSec = Math.floor(Date.now() / 1000) + CF_SESSION_TTL_SEC;
      const cfToken = env.SESSION_SIGNING_SECRET
        ? await signCfSessionToken({ uid: verified.uid, exp: expSec, r: elevated ? 1 : 0 }, env.SESSION_SIGNING_SECRET)
        : "";

      return Response.json(
        {
          ok: true,
          uid: verified.uid,
          emailVerified: true,
          sandbox: elevated,
          crown: elevated,
          cfToken,
          profile
        },
        { headers }
      );
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return Response.json(
        { ok: false, error: "Method not allowed" },
        { status: 405, headers: { ...headers, Allow: "GET, HEAD, OPTIONS" } }
      );
    }

    if (url.pathname === "/health") {
      return Response.json(
        {
          ok: true,
          service: "vanguard-field-mp",
          engine: "rust-wasm",
          storage: "sqlite-durable-object-hibernation",
          anticheat: "v7.5-fly-speed-bounds-ban",
          auth: "cloudflare-verified-session",
          freeTierOptimized: true,
          maxPlayersPerRoom: Number(env.MAX_PLAYERS_PER_ROOM || 8),
          maxSpectatorsPerRoom: 8,
          tickRateHz: Number(env.TICK_RATE_HZ || 15),
          version: "7.5.1"
        },
        { headers }
      );
    }

    if (url.pathname === "/ban-status") {
      const ipHash = await sha256Hex16(clientIp);
      const cid = sanitizeClientId(url.searchParams.get("cid") || "");
      if (getCleanBanCached(ipHash, cid)) {
        return Response.json({ ok: true, banned: false, cached: true }, { headers });
      }
      const banStub = env.MATCH_ROOMS.getByName(GLOBAL_BANS_DO_NAME);
      const qs = new URLSearchParams({ ipHash, cid });
      const res = await banStub.fetch(`https://internal/__bans/check?${qs.toString()}`);
      const data = await res.json();
      if (data && !data.banned) markCleanBanCached(ipHash, cid);
      return Response.json({ ok: true, ...data }, { headers });
    }

    if (url.pathname.startsWith("/rooms/")) {
      const code = sanitizeRoomCode(url.pathname.slice("/rooms/".length));
      if (!code) {
        return Response.json({ ok: false, error: "Invalid room code" }, { status: 400, headers });
      }
      const stub = env.MATCH_ROOMS.getByName(code);
      const res = await stub.fetch(request);
      const outHeaders = new Headers(res.headers);
      for (const [k, v] of Object.entries(headers)) outHeaders.set(k, v);
      return new Response(res.body, { status: res.status, headers: outHeaders });
    }

    if (url.pathname.startsWith("/ws/")) {
      const code = sanitizeRoomCode(url.pathname.slice("/ws/".length));
      if (!code) {
        return new Response("Invalid room code", { status: 400, headers });
      }
      const upgrade = request.headers.get("Upgrade");
      if (!upgrade || upgrade.toLowerCase() !== "websocket") {
        return new Response("Expected WebSocket Upgrade", { status: 426, headers });
      }
      const origin = request.headers.get("Origin") || "";
      if (!isAllowedOrigin(origin, env)) {
        return new Response("Forbidden origin", { status: 403, headers });
      }

      const ipHash = await sha256Hex16(clientIp);
      const cid = sanitizeClientId(url.searchParams.get("cid") || "");
      if (!getCleanBanCached(ipHash, cid)) {
        const banStub = env.MATCH_ROOMS.getByName(GLOBAL_BANS_DO_NAME);
        const qs = new URLSearchParams({ ipHash, cid });
        const banRes = await banStub.fetch(`https://internal/__bans/check?${qs.toString()}`);
        const banData = await banRes.json();
        if (banData && banData.banned) {
          const pair = new WebSocketPair();
          const [client, server] = Object.values(pair);
          server.accept();
          try { server.send(encodeBanFrame(banData.reason, banData.remainingMin)); } catch { /* ignore */ }
          server.close(4003, "Banned by Anti-Cheat");
          return new Response(null, { status: 101, webSocket: client });
        }
        markCleanBanCached(ipHash, cid);
      }

      const stub = env.MATCH_ROOMS.getByName(code);
      return stub.fetch(request);
    }

    return Response.json(
      { ok: false, error: "Not found", endpoints: ["/health", "/ban-status", "/auth/session", "/rooms/:code", "/ws/:code"] },
      { status: 404, headers }
    );
  }
};
