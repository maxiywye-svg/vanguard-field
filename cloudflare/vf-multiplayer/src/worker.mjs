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

const PBKDF2_ITERS = 65000;
const RECOVERY_ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomHex(byteLen = 12) {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
}

async function hashPassword(password) {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMat = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(String(password || "")),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERS, hash: "SHA-256" },
    keyMat,
    256
  );
  return `v8p$${PBKDF2_ITERS}$${b64UrlEncode(salt)}$${b64UrlEncode(new Uint8Array(bits))}`;
}

async function verifyPassword(password, stored) {
  if (!password || typeof stored !== "string" || !stored.startsWith("v8p$")) return false;
  const parts = stored.split("$");
  if (parts.length !== 4) return false;
  const iters = Number(parts[1]) || PBKDF2_ITERS;
  if (iters < 10000 || iters > 200000) return false;
  try {
    const salt = b64UrlDecode(parts[2]);
    const expected = b64UrlDecode(parts[3]);
    const keyMat = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(String(password)),
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt, iterations: iters, hash: "SHA-256" },
      keyMat,
      expected.length * 8
    );
    const actual = new Uint8Array(bits);
    if (actual.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
    return diff === 0;
  } catch {
    return false;
  }
}

async function hashRecoveryCode(raw) {
  const norm = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (norm.length < 6) return "";
  const data = new TextEncoder().encode(`vf-v8-rcode:${norm}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return b64UrlEncode(new Uint8Array(hash));
}

function generateRecoveryCodes(count = 6) {
  const out = [];
  const rnd = new Uint8Array(8);
  for (let i = 0; i < count; i++) {
    crypto.getRandomValues(rnd);
    let a = "";
    let b = "";
    for (let j = 0; j < 4; j++) a += RECOVERY_ALPHA[rnd[j] % RECOVERY_ALPHA.length];
    for (let j = 4; j < 8; j++) b += RECOVERY_ALPHA[rnd[j] % RECOVERY_ALPHA.length];
    out.push(`${a}-${b}`);
  }
  return out;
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
      // Safe idempotent column migrations for Cloudflare Social & V8 Auth backend
      try { this.ctx.storage.sql.exec("ALTER TABLE user_profiles ADD COLUMN username_lower TEXT NOT NULL DEFAULT ''"); } catch { /* exists */ }
      try { this.ctx.storage.sql.exec("ALTER TABLE user_profiles ADD COLUMN status TEXT NOT NULL DEFAULT 'online'"); } catch { /* exists */ }
      try { this.ctx.storage.sql.exec("ALTER TABLE user_profiles ADD COLUMN current_match TEXT DEFAULT NULL"); } catch { /* exists */ }
      try { this.ctx.storage.sql.exec("ALTER TABLE user_profiles ADD COLUMN password_hash TEXT NOT NULL DEFAULT ''"); } catch { /* exists */ }
      try { this.ctx.storage.sql.exec("ALTER TABLE user_profiles ADD COLUMN recovery_email TEXT NOT NULL DEFAULT ''"); } catch { /* exists */ }
      try { this.ctx.storage.sql.exec("ALTER TABLE user_profiles ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0"); } catch { /* exists */ }
      try { this.ctx.storage.sql.exec("ALTER TABLE user_profiles ADD COLUMN device_id TEXT NOT NULL DEFAULT ''"); } catch { /* exists */ }
      try { this.ctx.storage.sql.exec("ALTER TABLE user_profiles ADD COLUMN ip_hash TEXT NOT NULL DEFAULT ''"); } catch { /* exists */ }
      try { this.ctx.storage.sql.exec("ALTER TABLE user_profiles ADD COLUMN created_at INTEGER NOT NULL DEFAULT 0"); } catch { /* exists */ }
      try { this.ctx.storage.sql.exec("ALTER TABLE user_profiles ADD COLUMN email_verify_token TEXT NOT NULL DEFAULT ''"); } catch { /* exists */ }
      try { this.ctx.storage.sql.exec("ALTER TABLE user_profiles ADD COLUMN email_verify_exp INTEGER NOT NULL DEFAULT 0"); } catch { /* exists */ }
      this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS idx_profiles_uname ON user_profiles(username_lower)");
      this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS idx_profiles_fcode ON user_profiles(friend_code)");
      this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS idx_profiles_dev ON user_profiles(device_id)");
      this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS idx_profiles_ip ON user_profiles(ip_hash)");
      this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS idx_profiles_remail ON user_profiles(recovery_email)");
      this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS idx_profiles_evtok ON user_profiles(email_verify_token)");
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS recovery_codes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          uid TEXT NOT NULL,
          code_hash TEXT NOT NULL,
          used INTEGER NOT NULL DEFAULT 0,
          created_at INTEGER NOT NULL
        )
      `);
      this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS idx_rcodes_uid ON recovery_codes(uid, used)");
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS friend_requests (
          id TEXT PRIMARY KEY,
          from_uid TEXT NOT NULL,
          from_name TEXT NOT NULL,
          from_code TEXT NOT NULL,
          to_uid TEXT NOT NULL,
          to_name TEXT NOT NULL,
          to_code TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          created_at INTEGER NOT NULL
        )
      `);
      this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS idx_freq_to ON friend_requests(to_uid, status)");
      this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS idx_freq_from ON friend_requests(from_uid, status)");
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS friendships (
          pair_id TEXT PRIMARY KEY,
          uid_a TEXT NOT NULL,
          uid_b TEXT NOT NULL,
          created_at INTEGER NOT NULL
        )
      `);
      this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS idx_fr_a ON friendships(uid_a)");
      this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS idx_fr_b ON friendships(uid_b)");
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS room_invites (
          id TEXT PRIMARY KEY,
          from_uid TEXT NOT NULL,
          from_name TEXT NOT NULL,
          to_uid TEXT NOT NULL,
          room_code TEXT NOT NULL,
          map_id TEXT NOT NULL,
          map_title TEXT NOT NULL,
          mode TEXT NOT NULL DEFAULT 'tdm',
          status TEXT NOT NULL DEFAULT 'pending',
          created_at INTEGER NOT NULL
        )
      `);
      this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS idx_rinv_to ON room_invites(to_uid, status)");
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

  _upsertProfile(uid, usernameRaw, friendCodeRaw, emailHash, verifiedEmail = "") {
    const existing = this.ctx.storage.sql
      .exec("SELECT uid, username, friend_code, status, current_match, password_hash, recovery_email, email_verified, device_id, ip_hash, created_at FROM user_profiles WHERE uid = ?", uid)
      .toArray()[0];
    const cleanName = String(usernameRaw || "").trim().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 16);
    let username = existing
      ? existing.username
      : (USERNAME_RE.test(cleanName) ? cleanName : `Op${uid.slice(0, 5)}`);
    if (!existing) {
      const taken = this.ctx.storage.sql
        .exec("SELECT uid FROM user_profiles WHERE username_lower = ? AND uid != ?", username.toLowerCase(), uid)
        .toArray()[0];
      if (taken) {
        username = `${username.slice(0, 11)}_${uid.slice(0, 4)}`;
      }
    }
    let friendCode = existing
      ? existing.friend_code
      : (FRIEND_CODE_RE.test(friendCodeRaw || "") ? friendCodeRaw : makeFriendCode());
    if (!existing) {
      for (let attempt = 0; attempt < 4; attempt++) {
        const fcTaken = this.ctx.storage.sql
          .exec("SELECT uid FROM user_profiles WHERE friend_code = ? AND uid != ?", friendCode, uid)
          .toArray()[0];
        if (!fcTaken) break;
        friendCode = makeFriendCode();
      }
    }
    const nowMs = Date.now();
    const recEmail = verifiedEmail ? verifiedEmail.trim().toLowerCase() : (existing ? (existing.recovery_email || "") : "");
    const eVer = verifiedEmail ? 1 : (existing ? Number(existing.email_verified || 0) : 0);
    const pHash = existing ? (existing.password_hash || "") : "";
    const devId = existing ? (existing.device_id || "") : "";
    const ipH = existing ? (existing.ip_hash || "") : "";
    const createdAt = existing && existing.created_at ? Number(existing.created_at) : nowMs;
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO user_profiles (uid, username, username_lower, friend_code, email_hash, status, current_match, updated_at, password_hash, recovery_email, email_verified, device_id, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, 'online', NULL, ?, ?, ?, ?, ?, ?, ?)",
      uid,
      username,
      username.toLowerCase(),
      friendCode,
      emailHash || "",
      nowMs,
      pHash,
      recEmail,
      eVer,
      devId,
      ipH,
      createdAt
    );
    return { uid, username, friendCode, status: "online", currentMatch: null, recoveryEmail: recEmail, emailVerified: eVer === 1, updatedAt: nowMs };
  }

  _countUnusedRecoveryCodes(uid) {
    const row = this.ctx.storage.sql
      .exec("SELECT COUNT(*) AS cnt FROM recovery_codes WHERE uid = ? AND used = 0", uid)
      .toArray()[0];
    return row ? Number(row.cnt || 0) : 0;
  }

  async _v8Register(usernameRaw, passwordRaw, deviceIdRaw, ipHashRaw) {
    const clean = String(usernameRaw || "").trim().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 16);
    if (!USERNAME_RE.test(clean)) {
      return { ok: false, status: 400, error: "invalid_username", message: "El usuario debe tener 3 a 16 letras, números, _ o -." };
    }
    const pass = String(passwordRaw || "");
    if (pass.length < 6 || pass.length > 64) {
      return { ok: false, status: 400, error: "weak_password", message: "La contraseña debe tener entre 6 y 64 caracteres." };
    }
    const devId = sanitizeClientId(deviceIdRaw || "");
    const ipHash = String(ipHashRaw || "").slice(0, 32);

    // Enforce maximum 2 accounts per device OR IP
    if (devId) {
      const devCnt = this.ctx.storage.sql
        .exec("SELECT COUNT(*) AS cnt FROM user_profiles WHERE device_id = ?", devId)
        .toArray()[0];
      if (devCnt && Number(devCnt.cnt) >= 2) {
        return { ok: false, status: 403, error: "account_limit", message: "Límite alcanzado: solo puedes crear un máximo de 2 cuentas." };
      }
    }
    if (ipHash) {
      const ipCnt = this.ctx.storage.sql
        .exec("SELECT COUNT(*) AS cnt FROM user_profiles WHERE ip_hash = ?", ipHash)
        .toArray()[0];
      if (ipCnt && Number(ipCnt.cnt) >= 2) {
        return { ok: false, status: 403, error: "account_limit", message: "Límite alcanzado: solo se permiten hasta 2 cuentas desde esta conexión." };
      }
    }

    const lower = clean.toLowerCase();
    const taken = this.ctx.storage.sql
      .exec("SELECT uid FROM user_profiles WHERE username_lower = ?", lower)
      .toArray()[0];
    if (taken) {
      return { ok: false, status: 409, error: "username_taken", message: "Ese nombre ya está ocupado por otro jugador. Elige otro." };
    }

    const uid = `cf_${randomHex(10)}`;
    let friendCode = makeFriendCode();
    for (let i = 0; i < 5; i++) {
      const fcTaken = this.ctx.storage.sql
        .exec("SELECT uid FROM user_profiles WHERE friend_code = ?", friendCode)
        .toArray()[0];
      if (!fcTaken) break;
      friendCode = makeFriendCode();
    }
    const passwordHash = await hashPassword(pass);
    const nowMs = Date.now();
    this.ctx.storage.sql.exec(
      "INSERT INTO user_profiles (uid, username, username_lower, friend_code, email_hash, status, current_match, updated_at, password_hash, recovery_email, email_verified, device_id, ip_hash, created_at) VALUES (?, ?, ?, ?, '', 'online', NULL, ?, ?, '', 0, ?, ?, ?)",
      uid, clean, lower, friendCode, nowMs, passwordHash, devId, ipHash, nowMs
    );
    return {
      ok: true,
      uid,
      recoveryEmail: "",
      emailVerified: false,
      profile: { uid, username: clean, friendCode, status: "online", currentMatch: null, recoveryEmail: "", emailVerified: false, recoveryCodesLeft: 0 }
    };
  }

  async _v8Login(identifierRaw, passwordRaw) {
    const idRaw = String(identifierRaw || "").trim();
    const pass = String(passwordRaw || "");
    if (!idRaw || !pass) {
      return { ok: false, status: 400, error: "missing_fields", message: "Ingresa tu usuario y contraseña." };
    }
    let row = null;
    if (idRaw.includes("@")) {
      row = this.ctx.storage.sql
        .exec("SELECT uid, username, friend_code, password_hash, recovery_email, email_verified FROM user_profiles WHERE recovery_email = ?", idRaw.toLowerCase())
        .toArray()[0];
    } else {
      const lower = idRaw.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 16).toLowerCase();
      row = this.ctx.storage.sql
        .exec("SELECT uid, username, friend_code, password_hash, recovery_email, email_verified FROM user_profiles WHERE username_lower = ?", lower)
        .toArray()[0];
    }
    if (!row || !row.password_hash) {
      return { ok: false, status: 401, error: "invalid_credentials", message: "Usuario o contraseña incorrectos." };
    }
    const valid = await verifyPassword(pass, row.password_hash);
    if (!valid) {
      return { ok: false, status: 401, error: "invalid_credentials", message: "Usuario o contraseña incorrectos." };
    }
    const nowMs = Date.now();
    this.ctx.storage.sql.exec("UPDATE user_profiles SET status = 'online', updated_at = ? WHERE uid = ?", nowMs, row.uid);
    const codesLeft = this._countUnusedRecoveryCodes(row.uid);
    return {
      ok: true,
      uid: row.uid,
      recoveryEmail: row.recovery_email || "",
      emailVerified: Number(row.email_verified || 0) === 1,
      profile: {
        uid: row.uid,
        username: row.username,
        friendCode: row.friend_code,
        status: "online",
        currentMatch: null,
        recoveryEmail: row.recovery_email || "",
        emailVerified: Number(row.email_verified || 0) === 1,
        recoveryCodesLeft: codesLeft
      }
    };
  }

  _v8GetAccount(uid) {
    const row = this.ctx.storage.sql
      .exec("SELECT uid, username, friend_code, status, current_match, recovery_email, email_verified, password_hash FROM user_profiles WHERE uid = ?", uid)
      .toArray()[0];
    if (!row) return { ok: false, status: 404, error: "not_found" };
    let currentMatch = null;
    if (row.current_match) {
      try { currentMatch = JSON.parse(row.current_match); } catch { currentMatch = null; }
    }
    const codesLeft = this._countUnusedRecoveryCodes(uid);
    return {
      ok: true,
      uid: row.uid,
      recoveryEmail: row.recovery_email || "",
      emailVerified: Number(row.email_verified || 0) === 1,
      hasPassword: Boolean(row.password_hash),
      profile: {
        uid: row.uid,
        username: row.username,
        friendCode: row.friend_code,
        status: row.status || "online",
        currentMatch,
        recoveryEmail: row.recovery_email || "",
        emailVerified: Number(row.email_verified || 0) === 1,
        recoveryCodesLeft: codesLeft
      }
    };
  }

  async _v8SetRecoveryEmail(uid, emailRaw, verifiedFlag) {
    const email = String(emailRaw || "").trim().toLowerCase().slice(0, 96);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return { ok: false, status: 400, message: "Ingresa un correo electrónico válido." };
    }
    const taken = this.ctx.storage.sql
      .exec("SELECT uid FROM user_profiles WHERE recovery_email = ? AND uid != ?", email, uid)
      .toArray()[0];
    if (taken) {
      return { ok: false, status: 409, message: "Ese correo ya está vinculado a otra cuenta." };
    }
    const userRow = this.ctx.storage.sql
      .exec("SELECT username FROM user_profiles WHERE uid = ?", uid)
      .toArray()[0];
    const eHash = await sha256Hex16(email);
    const eVer = verifiedFlag ? 1 : 0;
    let verifyToken = "";
    let verifyExp = 0;
    if (!eVer) {
      const bytes = new Uint8Array(24);
      crypto.getRandomValues(bytes);
      verifyToken = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      verifyExp = Date.now() + 30 * 60 * 1000;
    }
    this.ctx.storage.sql.exec(
      "UPDATE user_profiles SET recovery_email = ?, email_hash = ?, email_verified = ?, email_verify_token = ?, email_verify_exp = ?, updated_at = ? WHERE uid = ?",
      email, eHash, eVer, verifyToken, verifyExp, Date.now(), uid
    );
    return {
      ok: true,
      recoveryEmail: email,
      emailVerified: eVer === 1,
      verifyToken,
      username: userRow ? String(userRow.username || "") : "",
      message: eVer === 1
        ? "Correo de recuperación verificado y guardado."
        : "Te enviamos un correo de verificación. Ábrelo para confirmar que el correo es tuyo."
    };
  }

  _v8VerifyEmailToken(tokenRaw) {
    const token = String(tokenRaw || "").trim();
    if (!/^[a-f0-9]{32,64}$/i.test(token)) {
      return { ok: false, status: 400, message: "El enlace de verificación no es válido." };
    }
    const row = this.ctx.storage.sql
      .exec("SELECT uid, username, recovery_email, email_verify_exp FROM user_profiles WHERE email_verify_token = ?", token)
      .toArray()[0];
    if (!row) {
      return { ok: false, status: 404, message: "Este enlace ya fue utilizado o no existe." };
    }
    if (Date.now() > Number(row.email_verify_exp || 0)) {
      return { ok: false, status: 410, message: "El enlace de verificación expiró (30 minutos). Solicita uno nuevo desde Seguridad." };
    }
    this.ctx.storage.sql.exec(
      "UPDATE user_profiles SET email_verified = 1, email_verify_token = '', email_verify_exp = 0, updated_at = ? WHERE uid = ?",
      Date.now(), row.uid
    );
    return {
      ok: true,
      uid: row.uid,
      username: String(row.username || ""),
      recoveryEmail: String(row.recovery_email || "")
    };
  }

  async _v8ChangePassword(uid, currentPasswordRaw, newPasswordRaw) {
    const newPass = String(newPasswordRaw || "");
    if (newPass.length < 6 || newPass.length > 64) {
      return { ok: false, status: 400, message: "La nueva contraseña debe tener entre 6 y 64 caracteres." };
    }
    const row = this.ctx.storage.sql
      .exec("SELECT password_hash FROM user_profiles WHERE uid = ?", uid)
      .toArray()[0];
    if (!row) return { ok: false, status: 404, message: "Cuenta no encontrada." };
    if (row.password_hash) {
      const ok = await verifyPassword(String(currentPasswordRaw || ""), row.password_hash);
      if (!ok) {
        return { ok: false, status: 401, message: "La contraseña actual es incorrecta." };
      }
    }
    const nextHash = await hashPassword(newPass);
    this.ctx.storage.sql.exec(
      "UPDATE user_profiles SET password_hash = ?, updated_at = ? WHERE uid = ?",
      nextHash, Date.now(), uid
    );
    return { ok: true, message: "Contraseña actualizada correctamente." };
  }

  async _v8GenerateRecoveryCodes(uid) {
    const exists = this.ctx.storage.sql
      .exec("SELECT uid FROM user_profiles WHERE uid = ?", uid)
      .toArray()[0];
    if (!exists) return { ok: false, status: 404, message: "Cuenta no encontrada." };
    this.ctx.storage.sql.exec("DELETE FROM recovery_codes WHERE uid = ?", uid);
    const codes = generateRecoveryCodes(6);
    const nowMs = Date.now();
    for (const c of codes) {
      const h = await hashRecoveryCode(c);
      this.ctx.storage.sql.exec(
        "INSERT INTO recovery_codes (uid, code_hash, used, created_at) VALUES (?, ?, 0, ?)",
        uid, h, nowMs
      );
    }
    return { ok: true, codes, recoveryCodesLeft: codes.length, message: "Se generaron 6 códigos de recuperación de un solo uso." };
  }

  async _v8RecoverPassword(identifierRaw, recoveryCodeRaw, newPasswordRaw) {
    const idRaw = String(identifierRaw || "").trim();
    const newPass = String(newPasswordRaw || "");
    if (!idRaw || !recoveryCodeRaw || newPass.length < 6 || newPass.length > 64) {
      return { ok: false, status: 400, message: "Completa usuario, código de recuperación y nueva contraseña (mín. 6 caracteres)." };
    }
    let row = null;
    if (idRaw.includes("@")) {
      row = this.ctx.storage.sql
        .exec("SELECT uid, username FROM user_profiles WHERE recovery_email = ?", idRaw.toLowerCase())
        .toArray()[0];
    } else {
      const lower = idRaw.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 16).toLowerCase();
      row = this.ctx.storage.sql
        .exec("SELECT uid, username FROM user_profiles WHERE username_lower = ?", lower)
        .toArray()[0];
    }
    if (!row) {
      return { ok: false, status: 401, message: "Usuario o código de recuperación inválido." };
    }
    const cHash = await hashRecoveryCode(recoveryCodeRaw);
    if (!cHash) {
      return { ok: false, status: 401, message: "Código de recuperación inválido." };
    }
    const codeRow = this.ctx.storage.sql
      .exec("SELECT id FROM recovery_codes WHERE uid = ? AND code_hash = ? AND used = 0 LIMIT 1", row.uid, cHash)
      .toArray()[0];
    if (!codeRow) {
      return { ok: false, status: 401, message: "Código de recuperación incorrecto o ya utilizado." };
    }
    const nextHash = await hashPassword(newPass);
    this.ctx.storage.sql.exec("UPDATE recovery_codes SET used = 1 WHERE id = ?", codeRow.id);
    this.ctx.storage.sql.exec("UPDATE user_profiles SET password_hash = ?, updated_at = ? WHERE uid = ?", nextHash, Date.now(), row.uid);
    return { ok: true, message: `Contraseña restablecida para ${row.username}. Ya puedes iniciar sesión.` };
  }

  _socialSync(uid) {
    const nowMs = Date.now();
    const staleCutoff = nowMs - 90_000;
    const inviteCutoff = nowMs - 15 * 60_000;
    // Prune expired invites
    this.ctx.storage.sql.exec("DELETE FROM room_invites WHERE created_at < ?", inviteCutoff);

    const profRow = this.ctx.storage.sql
      .exec("SELECT uid, username, friend_code, status, current_match, updated_at FROM user_profiles WHERE uid = ?", uid)
      .toArray()[0];
    if (!profRow) return { ok: false, error: "profile_not_found" };

    // Keep caller's presence fresh on sync (unless explicitly offline)
    if (profRow.status !== "offline") {
      this.ctx.storage.sql.exec("UPDATE user_profiles SET updated_at = ? WHERE uid = ?", nowMs, uid);
    }

    let currentMatch = null;
    if (profRow.current_match) {
      try { currentMatch = JSON.parse(profRow.current_match); } catch { currentMatch = null; }
    }
    const profile = {
      uid: profRow.uid,
      username: profRow.username,
      friendCode: profRow.friend_code,
      status: profRow.status || "online",
      currentMatch
    };

    const incomingRequests = this.ctx.storage.sql
      .exec("SELECT id, from_uid, from_name, from_code, to_uid, to_name, to_code, status FROM friend_requests WHERE to_uid = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 25", uid)
      .toArray()
      .map((r) => ({
        id: r.id,
        fromUid: r.from_uid,
        fromName: r.from_name,
        fromCode: r.from_code,
        toUid: r.to_uid,
        toName: r.to_name,
        toCode: r.to_code,
        status: r.status
      }));

    const outgoingRequests = this.ctx.storage.sql
      .exec("SELECT id, from_uid, from_name, from_code, to_uid, to_name, to_code, status FROM friend_requests WHERE from_uid = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 25", uid)
      .toArray()
      .map((r) => ({
        id: r.id,
        fromUid: r.from_uid,
        fromName: r.from_name,
        fromCode: r.from_code,
        toUid: r.to_uid,
        toName: r.to_name,
        toCode: r.to_code,
        status: r.status
      }));

    const roomInvites = this.ctx.storage.sql
      .exec("SELECT id, from_uid, from_name, to_uid, room_code, map_id, map_title, mode, status FROM room_invites WHERE to_uid = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 15", uid)
      .toArray()
      .map((i) => ({
        id: i.id,
        fromUid: i.from_uid,
        fromName: i.from_name,
        toUid: i.to_uid,
        roomCode: i.room_code,
        mapId: i.map_id,
        mapTitle: i.map_title,
        mode: i.mode,
        status: i.status
      }));

    const friendRows = this.ctx.storage.sql
      .exec(`
        SELECT p.uid, p.username, p.friend_code, p.status, p.current_match, p.updated_at
        FROM friendships f
        JOIN user_profiles p ON p.uid = CASE WHEN f.uid_a = ? THEN f.uid_b ELSE f.uid_a END
        WHERE f.uid_a = ? OR f.uid_b = ?
        LIMIT 64
      `, uid, uid, uid)
      .toArray();

    const friends = friendRows.map((p) => {
      const isFresh = Number(p.updated_at) >= staleCutoff;
      let cm = null;
      if (isFresh && p.current_match) {
        try { cm = JSON.parse(p.current_match); } catch { cm = null; }
      }
      return {
        uid: p.uid,
        username: p.username,
        friendCode: p.friend_code,
        status: isFresh ? (p.status || "online") : "offline",
        currentMatch: cm
      };
    });

    return { ok: true, profile, friends, incomingRequests, outgoingRequests, roomInvites };
  }

  _socialUpdateUsername(uid, usernameRaw) {
    const clean = String(usernameRaw || "").trim().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 16);
    if (!USERNAME_RE.test(clean)) {
      return { ok: false, message: "El usuario debe tener 3 a 16 caracteres (letras, números, _ o -)." };
    }
    const lower = clean.toLowerCase();
    const taken = this.ctx.storage.sql
      .exec("SELECT uid FROM user_profiles WHERE username_lower = ? AND uid != ?", lower, uid)
      .toArray()[0];
    if (taken) {
      return { ok: false, message: "Ese nombre ya está en uso." };
    }
    const nowMs = Date.now();
    this.ctx.storage.sql.exec(
      "UPDATE user_profiles SET username = ?, username_lower = ?, updated_at = ? WHERE uid = ?",
      clean, lower, nowMs, uid
    );
    this.ctx.storage.sql.exec("UPDATE friend_requests SET from_name = ? WHERE from_uid = ? AND status = 'pending'", clean, uid);
    this.ctx.storage.sql.exec("UPDATE friend_requests SET to_name = ? WHERE to_uid = ? AND status = 'pending'", clean, uid);
    return { ok: true, username: clean, message: `Usuario actualizado: ${clean}` };
  }

  _socialSendFriendRequest(uid, queryRaw) {
    const q = String(queryRaw || "").trim();
    if (!q) return { ok: false, message: "Escribe un ID VF-XXXXXX o un usuario." };
    const sender = this.ctx.storage.sql
      .exec("SELECT uid, username, friend_code FROM user_profiles WHERE uid = ?", uid)
      .toArray()[0];
    if (!sender) return { ok: false, message: "Perfil no encontrado." };

    const upper = q.toUpperCase();
    let target = null;
    if (FRIEND_CODE_RE.test(upper)) {
      target = this.ctx.storage.sql
        .exec("SELECT uid, username, friend_code FROM user_profiles WHERE friend_code = ?", upper)
        .toArray()[0];
    } else {
      const lower = q.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 16).toLowerCase();
      if (lower.length >= 3) {
        target = this.ctx.storage.sql
          .exec("SELECT uid, username, friend_code FROM user_profiles WHERE username_lower = ?", lower)
          .toArray()[0];
      }
    }
    if (!target) return { ok: false, message: "Jugador no encontrado." };
    if (target.uid === uid) return { ok: false, message: "No puedes agregarte a ti mismo." };

    const pairId = uid < target.uid ? `${uid}_${target.uid}` : `${target.uid}_${uid}`;
    const already = this.ctx.storage.sql
      .exec("SELECT pair_id FROM friendships WHERE pair_id = ?", pairId)
      .toArray()[0];
    if (already) return { ok: false, message: `${target.username} ya está en tu lista de amigos.` };

    const reqId = `${uid}_${target.uid}`;
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO friend_requests (id, from_uid, from_name, from_code, to_uid, to_name, to_code, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)",
      reqId, sender.uid, sender.username, sender.friend_code, target.uid, target.username, target.friend_code, Date.now()
    );
    return { ok: true, message: `Solicitud enviada a ${target.username}.` };
  }

  _socialRespondFriendRequest(uid, reqId, accept) {
    const req = this.ctx.storage.sql
      .exec("SELECT id, from_uid, from_name, to_uid FROM friend_requests WHERE id = ? AND to_uid = ? AND status = 'pending'", String(reqId || ""), uid)
      .toArray()[0];
    if (!req) return { ok: false, message: "Solicitud no encontrada." };
    const nextStatus = accept ? "accepted" : "declined";
    this.ctx.storage.sql.exec("UPDATE friend_requests SET status = ? WHERE id = ?", nextStatus, req.id);
    if (accept) {
      const a = uid < req.from_uid ? uid : req.from_uid;
      const b = uid < req.from_uid ? req.from_uid : uid;
      const pairId = `${a}_${b}`;
      this.ctx.storage.sql.exec(
        "INSERT OR REPLACE INTO friendships (pair_id, uid_a, uid_b, created_at) VALUES (?, ?, ?, ?)",
        pairId, a, b, Date.now()
      );
      // Clear any reverse pending request
      this.ctx.storage.sql.exec("UPDATE friend_requests SET status = 'accepted' WHERE from_uid = ? AND to_uid = ? AND status = 'pending'", uid, req.from_uid);
    }
    return { ok: true, message: accept ? `${req.from_name} ahora es tu amigo.` : "Solicitud rechazada." };
  }

  _socialSendRoomInvite(uid, friendUid, roomInfo = {}) {
    const sender = this.ctx.storage.sql
      .exec("SELECT uid, username FROM user_profiles WHERE uid = ?", uid)
      .toArray()[0];
    if (!sender) return { ok: false, message: "Perfil no encontrado." };
    const targetUid = String(friendUid || "").trim().slice(0, 128);
    if (!targetUid || targetUid === uid) return { ok: false, message: "Destinatario no válido." };

    const roomCode = String(roomInfo.roomCode || "").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 16) || `VF-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const mapId = String(roomInfo.mapId || "de_polvo").slice(0, 24);
    const mapTitle = String(roomInfo.mapTitle || "Polvo").slice(0, 24);
    const mode = roomInfo.mode === "ffa" ? "ffa" : "tdm";
    const invId = `${uid}_${targetUid}_${Date.now()}`;
    this.ctx.storage.sql.exec(
      "INSERT INTO room_invites (id, from_uid, from_name, to_uid, room_code, map_id, map_title, mode, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)",
      invId, uid, sender.username, targetUid, roomCode, mapId, mapTitle, mode, Date.now()
    );
    return { ok: true, roomCode, message: `Invitación enviada (sala ${roomCode}).` };
  }

  _socialRespondRoomInvite(uid, inviteId, accept) {
    const inv = this.ctx.storage.sql
      .exec("SELECT id, from_uid, from_name, to_uid, room_code, map_id, map_title, mode FROM room_invites WHERE id = ? AND to_uid = ?", String(inviteId || ""), uid)
      .toArray()[0];
    if (!inv) return { ok: false, message: "Invitación no encontrada." };
    this.ctx.storage.sql.exec("UPDATE room_invites SET status = ? WHERE id = ?", accept ? "accepted" : "declined", inv.id);
    return {
      ok: true,
      invite: {
        id: inv.id,
        fromUid: inv.from_uid,
        fromName: inv.from_name,
        toUid: inv.to_uid,
        roomCode: inv.room_code,
        mapId: inv.map_id,
        mapTitle: inv.map_title,
        mode: inv.mode
      }
    };
  }

  _socialSetPresence(uid, statusRaw, matchInfo) {
    const safeStatus = (statusRaw === "online" || statusRaw === "in_match" || statusRaw === "offline") ? statusRaw : "online";
    let cleanMatchJson = null;
    if (matchInfo && safeStatus === "in_match" && typeof matchInfo === "object") {
      cleanMatchJson = JSON.stringify({
        mode: String(matchInfo.mode || "tdm").slice(0, 12),
        mapId: String(matchInfo.mapId || "de_polvo").slice(0, 24),
        mapTitle: String(matchInfo.mapTitle || "Polvo").slice(0, 24),
        roomCode: String(matchInfo.roomCode || "").slice(0, 16)
      });
    }
    this.ctx.storage.sql.exec(
      "UPDATE user_profiles SET status = ?, current_match = ?, updated_at = ? WHERE uid = ?",
      safeStatus, cleanMatchJson, Date.now(), uid
    );
    return { ok: true };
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
      if (url.pathname.startsWith("/__auth/")) {
        const body = request.method === "POST" ? await request.json().catch(() => ({})) : {};
        if (url.pathname === "/__auth/profile" && request.method === "POST") {
          if (!body || typeof body.uid !== "string" || body.uid.length < 4) {
            return Response.json({ ok: false }, { status: 400 });
          }
          const profile = this._upsertProfile(
            body.uid.slice(0, 128),
            body.username || "",
            body.friendCode || "",
            body.emailHash || "",
            body.verifiedEmail || ""
          );
          return Response.json({ ok: true, profile });
        }
        if (url.pathname === "/__auth/register" && request.method === "POST") {
          const res = await this._v8Register(body.username, body.password, body.deviceId, body.ipHash);
          return Response.json(res, { status: res.status || (res.ok ? 200 : 400) });
        }
        if (url.pathname === "/__auth/login" && request.method === "POST") {
          const res = await this._v8Login(body.username, body.password);
          return Response.json(res, { status: res.status || (res.ok ? 200 : 401) });
        }
        if (url.pathname === "/__auth/recover" && request.method === "POST") {
          const res = await this._v8RecoverPassword(body.username, body.recoveryCode, body.newPassword);
          return Response.json(res, { status: res.status || (res.ok ? 200 : 400) });
        }
        if (url.pathname === "/__auth/me") {
          const uid = String(url.searchParams.get("uid") || body.uid || "").slice(0, 128);
          const res = this._v8GetAccount(uid);
          return Response.json(res, { status: res.status || (res.ok ? 200 : 404) });
        }
        if (url.pathname === "/__auth/security/email" && request.method === "POST") {
          const res = await this._v8SetRecoveryEmail(String(body.uid || "").slice(0, 128), body.email, Boolean(body.emailVerified));
          return Response.json(res, { status: res.status || (res.ok ? 200 : 400) });
        }
        if (url.pathname === "/__auth/security/password" && request.method === "POST") {
          const res = await this._v8ChangePassword(String(body.uid || "").slice(0, 128), body.currentPassword, body.newPassword);
          return Response.json(res, { status: res.status || (res.ok ? 200 : 400) });
        }
        if (url.pathname === "/__auth/security/recovery-codes" && request.method === "POST") {
          const res = await this._v8GenerateRecoveryCodes(String(body.uid || "").slice(0, 128));
          return Response.json(res, { status: res.status || (res.ok ? 200 : 400) });
        }
        if (url.pathname === "/__auth/verify-email" && request.method === "POST") {
          const res = this._v8VerifyEmailToken(body.token);
          return Response.json(res, { status: res.status || (res.ok ? 200 : 400) });
        }
      }
      if (url.pathname.startsWith("/__social/")) {
        const body = request.method === "POST" ? await request.json().catch(() => ({})) : {};
        const uid = String(body.uid || url.searchParams.get("uid") || "").slice(0, 128);
        if (!uid || uid.length < 4) {
          return Response.json({ ok: false, error: "invalid_uid" }, { status: 400 });
        }
        if (url.pathname === "/__social/sync") {
          return Response.json(this._socialSync(uid));
        }
        if (url.pathname === "/__social/username") {
          return Response.json(this._socialUpdateUsername(uid, body.username || ""));
        }
        if (url.pathname === "/__social/friend-request") {
          return Response.json(this._socialSendFriendRequest(uid, body.query || ""));
        }
        if (url.pathname === "/__social/friend-respond") {
          return Response.json(this._socialRespondFriendRequest(uid, body.reqId || "", Boolean(body.accept)));
        }
        if (url.pathname === "/__social/room-invite") {
          return Response.json(this._socialSendRoomInvite(uid, body.friendUid || "", body.roomInfo || {}));
        }
        if (url.pathname === "/__social/invite-respond") {
          return Response.json(this._socialRespondRoomInvite(uid, body.inviteId || "", Boolean(body.accept)));
        }
        if (url.pathname === "/__social/presence") {
          return Response.json(this._socialSetPresence(uid, body.status || "online", body.currentMatch || null));
        }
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

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const VF_CREST_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" fill="none" aria-label="Vanguard Field Logo">
  <defs>
    <linearGradient id="vfShield" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="52%" stop-color="#f59e0b"/>
      <stop offset="100%" stop-color="#fb7185"/>
    </linearGradient>
    <linearGradient id="vfInner" x1="14" y1="10" x2="50" y2="54" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#172336"/>
      <stop offset="100%" stop-color="#0b1220"/>
    </linearGradient>
  </defs>
  <path d="M32 4L56 13.5V31.5C56 46.2 45.8 55.8 32 60C18.2 55.8 8 46.2 8 31.5V13.5L32 4Z" fill="url(#vfInner)" stroke="url(#vfShield)" stroke-width="3"/>
  <path d="M20 22L28.5 44H35.5L44 22H37.8L32 37.5L26.2 22H20Z" fill="#f8fafc"/>
  <circle cx="32" cy="18" r="3" fill="#f59e0b"/>
  <path d="M16 32H22M42 32H48" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/>
</svg>`;

function renderBrandedEmailHtml(username, verifyUrl) {
  const safeUser = escapeHtml(username || "Operador");
  const safeUrl = escapeHtml(verifyUrl);
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Verifica tu correo — Vanguard Field</title>
  <style>
    body{margin:0;padding:0;background:#080d18;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#e5edf7;}
    .wrap{max-width:560px;margin:0 auto;padding:32px 16px;}
    .card{background:linear-gradient(160deg,#121c2e 0%,#0b1220 100%);border:1px solid rgba(56,189,248,0.28);border-radius:18px;padding:32px 28px;box-shadow:0 24px 60px rgba(0,0,0,0.5);}
    .logo-row{display:flex;align-items:center;gap:14px;margin-bottom:22px;}
    .brand{font-size:20px;font-weight:900;letter-spacing:0.12em;color:#f8fafc;margin:0;}
    .sub{font-size:11px;letter-spacing:0.18em;color:#38bdf8;font-weight:700;margin:2px 0 0;}
    h1{font-size:22px;margin:0 0 12px;color:#ffffff;}
    p{font-size:14px;line-height:1.65;color:#cbd5e1;margin:0 0 18px;}
    .cta{display:inline-block;padding:14px 28px;border-radius:12px;background:linear-gradient(90deg,#0284c7,#2563eb,#f59e0b);color:#ffffff!important;text-decoration:none;font-weight:800;letter-spacing:0.08em;font-size:14px;}
    .note{margin-top:22px;padding-top:16px;border-top:1px solid rgba(148,163,184,0.18);font-size:12px;color:#94a3b8;}
    .fallback{word-break:break-all;font-size:11px;color:#38bdf8;}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="logo-row">
        ${VF_CREST_SVG}
        <div>
          <div class="brand">VANGUARD FIELD</div>
          <div class="sub">CENTRO DE SEGURIDAD TÁCTICA</div>
        </div>
      </div>
      <h1>Confirma tu correo de recuperación</h1>
      <p>Hola <strong>${safeUser}</strong>, recibimos una solicitud para vincular este correo como método oficial de recuperación en tu cuenta de <strong>Vanguard Field</strong>.</p>
      <p>Haz clic en el siguiente botón para verificar que este correo te pertenece:</p>
      <p style="margin:24px 0;"><a class="cta" href="${safeUrl}">VERIFICAR MI CORREO</a></p>
      <div class="note">
        Este enlace expira en <strong>30 minutos</strong>. Si no realizaste esta solicitud, puedes ignorar este mensaje con total seguridad.<br/><br/>
        Enlace directo: <span class="fallback">${safeUrl}</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function renderVerifyLandingHtml({ ok, title, message, username }) {
  const safeTitle = escapeHtml(title || (ok ? "Correo verificado" : "No se pudo verificar"));
  const safeMsg = escapeHtml(message || "");
  const safeUser = escapeHtml(username || "");
  const accent = ok ? "#22c55e" : "#f43f5e";
  const badgeText = ok ? "VERIFICACIÓN COMPLETADA" : "VERIFICACIÓN FALLIDA";
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${safeTitle} — Vanguard Field</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0;}
    body{min-height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 20% 20%,#16243b 0%,#080d18 65%);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f1f5f9;overflow:hidden;padding:20px;}
    #vf-bg{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;opacity:0.55;}
    .card{position:relative;z-index:1;width:100%;max-width:480px;background:rgba(13,20,34,0.92);border:1px solid rgba(56,189,248,0.32);border-radius:20px;padding:34px 28px;text-align:center;box-shadow:0 28px 70px rgba(0,0,0,0.6),0 0 36px rgba(56,189,248,0.12);backdrop-filter:blur(12px);}
    .logo{display:inline-flex;align-items:center;justify-content:center;margin-bottom:14px;animation:floatLogo 3.4s ease-in-out infinite;}
    @keyframes floatLogo{0%,100%{transform:translateY(0);}50%{transform:translateY(-6px);}}
    .brand{font-size:21px;font-weight:900;letter-spacing:0.14em;color:#f8fafc;}
    .badge{display:inline-block;margin:14px 0 10px;padding:6px 14px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:0.12em;color:${accent};border:1px solid ${accent};background:rgba(255,255,255,0.03);}
    h1{font-size:24px;font-weight:800;margin-bottom:10px;color:#ffffff;}
    .user-pill{display:inline-block;margin-bottom:12px;padding:4px 12px;border-radius:8px;background:rgba(56,189,248,0.12);color:#7dd3fc;font-size:13px;font-weight:700;}
    p{font-size:14px;line-height:1.65;color:#cbd5e1;margin-bottom:24px;}
    .btn{display:inline-block;width:100%;padding:14px 22px;border-radius:12px;border:none;background:linear-gradient(90deg,#0284c7,#2563eb,#f59e0b);color:#ffffff;font-size:14px;font-weight:800;letter-spacing:0.1em;text-decoration:none;cursor:pointer;transition:transform 0.15s ease,box-shadow 0.15s ease;}
    .btn:hover{transform:translateY(-2px);box-shadow:0 12px 26px rgba(37,99,235,0.4);}
    .foot{margin-top:16px;font-size:12px;color:#64748b;}
  </style>
</head>
<body>
  <canvas id="vf-bg"></canvas>
  <main class="card">
    <div class="logo">${VF_CREST_SVG}</div>
    <div class="brand">VANGUARD FIELD</div>
    <div class="badge">${badgeText}</div>
    <h1>${safeTitle}</h1>
    ${safeUser ? `<div class="user-pill">Cuenta: ${safeUser}</div>` : ""}
    <p>${safeMsg}</p>
    <a class="btn" id="vf-return-btn" href="https://juego-de-guerra.vercel.app">VOLVER A VANGUARD FIELD</a>
    <div class="foot" id="vf-countdown">Seguridad oficial de Vanguard Field V8.1</div>
  </main>
  <script>
    (function(){
      var c = document.getElementById('vf-bg');
      if (!c) return;
      var ctx = c.getContext('2d');
      var w = c.width = window.innerWidth, h = c.height = window.innerHeight;
      var pts = [];
      for (var i = 0; i < 36; i++) {
        pts.push({ x: Math.random()*w, y: Math.random()*h, vx: (Math.random()-0.5)*0.45, vy: (Math.random()-0.5)*0.45, r: 1.4 + Math.random()*2.2 });
      }
      function tick(){
        ctx.clearRect(0,0,w,h);
        ctx.fillStyle = '${accent}';
        for (var i=0;i<pts.length;i++){
          var p = pts[i];
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill();
        }
        requestAnimationFrame(tick);
      }
      tick();
      if (${ok ? "true" : "false"}) {
        var sec = 8;
        var cd = document.getElementById('vf-countdown');
        var iv = setInterval(function(){
          sec--;
          if (cd && sec > 0) cd.textContent = 'Redirigiendo al juego en ' + sec + 's...';
          if (sec <= 0) { clearInterval(iv); window.location.href = 'https://juego-de-guerra.vercel.app'; }
        }, 1000);
      }
    })();
  </script>
</body>
</html>`;
}

async function sendRecoveryEmailViaResend(env, toEmail, username, verifyUrl) {
  const apiKey = String(env.RESEND_API_KEY || "").trim();
  if (!apiKey) return { sent: false, reason: "no_resend_key" };
  const fromAddr = String(env.RESEND_FROM || "Vanguard Field <onboarding@resend.dev>").trim();
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: fromAddr,
        to: [toEmail],
        subject: "Verifica tu correo de recuperación — Vanguard Field",
        html: renderBrandedEmailHtml(username, verifyUrl)
      })
    });
    return { sent: res.ok, status: res.status };
  } catch {
    return { sent: false, reason: "network_error" };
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
            emailHash,
            verifiedEmail: verified.email || ""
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

    // Public HTML/CSS/JS Email Verification Landing Page (clicked directly from email inbox)
    if (url.pathname === "/auth/verify-email" && request.method === "GET") {
      const htmlHeaders = {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "no-referrer"
      };
      const tokenParam = String(url.searchParams.get("token") || "").trim();
      const verifiedParam = url.searchParams.get("verified");
      if (tokenParam) {
        const authStub = env.MATCH_ROOMS.getByName(AUTH_STORE_DO_NAME);
        const vRes = await authStub.fetch("https://internal/__auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: tokenParam })
        });
        const vData = await vRes.json().catch(() => ({ ok: false, message: "Error al verificar el correo." }));
        const html = renderVerifyLandingHtml({
          ok: Boolean(vData && vData.ok),
          title: vData && vData.ok ? "¡Correo verificado!" : "No se pudo verificar",
          message: vData && vData.ok
            ? "Tu correo de recuperación quedó confirmado en Vanguard Field. Ya puedes regresar al juego."
            : (vData && vData.message) || "El enlace expiró o ya fue utilizado.",
          username: (vData && vData.username) || ""
        });
        return new Response(html, { status: vData && vData.ok ? 200 : 400, headers: htmlHeaders });
      }
      if (verifiedParam === "1") {
        const html = renderVerifyLandingHtml({
          ok: true,
          title: "¡Correo verificado!",
          message: "Confirmamos tu dirección de correo. Vuelve a Vanguard Field y pulsa \"Ya verifiqué mi correo\" en Seguridad para completar el enlace.",
          username: ""
        });
        return new Response(html, { status: 200, headers: htmlHeaders });
      }
      const html = renderVerifyLandingHtml({
        ok: false,
        title: "Enlace inválido",
        message: "Este enlace de verificación no es válido o expiró. Solicita uno nuevo desde el panel de Seguridad del juego.",
        username: ""
      });
      return new Response(html, { status: 400, headers: htmlHeaders });
    }

    // Native Cloudflare V8 Auth & Security Endpoints (/auth/register, /auth/login, /auth/recover, /auth/me, /auth/security/*)
    if (url.pathname.startsWith("/auth/")) {
      const origin = request.headers.get("Origin") || "";
      if (!isAllowedOrigin(origin, env)) {
        return Response.json({ ok: false, error: "Forbidden origin" }, { status: 403, headers });
      }
      const authStub = env.MATCH_ROOMS.getByName(AUTH_STORE_DO_NAME);

      if (url.pathname === "/auth/me" && request.method === "GET") {
        const authHeader = request.headers.get("Authorization") || "";
        const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
        const session = env.SESSION_SIGNING_SECRET
          ? await verifyCfSessionToken(token, env.SESSION_SIGNING_SECRET)
          : null;
        if (!session || typeof session.uid !== "string" || session.uid.length < 4) {
          return Response.json({ ok: false, error: "unauthorized" }, { status: 401, headers });
        }
        const res = await authStub.fetch(`https://internal/__auth/me?uid=${encodeURIComponent(session.uid)}`);
        const data = await res.json();
        if (!data || !data.ok) return Response.json({ ok: false, error: "not_found" }, { status: 401, headers });
        const elevated = Boolean(data.emailVerified && isElevatedEmail(data.recoveryEmail, env));
        const expSec = Math.floor(Date.now() / 1000) + CF_SESSION_TTL_SEC;
        const freshToken = env.SESSION_SIGNING_SECRET
          ? await signCfSessionToken({ uid: data.uid, exp: expSec, r: elevated ? 1 : 0 }, env.SESSION_SIGNING_SECRET)
          : token;
        return Response.json(
          { ok: true, uid: data.uid, sandbox: elevated, crown: elevated, cfToken: freshToken, profile: data.profile, hasPassword: data.hasPassword },
          { headers }
        );
      }

      if (request.method !== "POST") {
        return Response.json({ ok: false, error: "Method not allowed" }, { status: 405, headers: { ...headers, Allow: "GET, POST, OPTIONS" } });
      }
      const rawBody = await request.text();
      if (!rawBody || rawBody.length > MAX_AUTH_BODY_BYTES) {
        return Response.json({ ok: false, error: "Invalid payload" }, { status: 400, headers });
      }
      let body;
      try { body = JSON.parse(rawBody); } catch {
        return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400, headers });
      }

      if (url.pathname === "/auth/register") {
        const ipHash = await sha256Hex16(clientIp);
        const res = await authStub.fetch("https://internal/__auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: body.username || "",
            password: body.password || "",
            deviceId: body.deviceId || "",
            ipHash
          })
        });
        const data = await res.json();
        if (!data || !data.ok) {
          return Response.json(data || { ok: false, message: "No se pudo crear la cuenta." }, { status: res.status, headers });
        }
        const expSec = Math.floor(Date.now() / 1000) + CF_SESSION_TTL_SEC;
        const cfToken = env.SESSION_SIGNING_SECRET
          ? await signCfSessionToken({ uid: data.uid, exp: expSec, r: 0 }, env.SESSION_SIGNING_SECRET)
          : "";
        return Response.json({ ok: true, uid: data.uid, sandbox: false, crown: false, cfToken, profile: data.profile }, { headers });
      }

      if (url.pathname === "/auth/login") {
        const res = await authStub.fetch("https://internal/__auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: body.username || "", password: body.password || "" })
        });
        const data = await res.json();
        if (!data || !data.ok) {
          return Response.json(data || { ok: false, message: "Usuario o contraseña incorrectos." }, { status: res.status, headers });
        }
        const elevated = Boolean(data.emailVerified && isElevatedEmail(data.recoveryEmail, env));
        const expSec = Math.floor(Date.now() / 1000) + CF_SESSION_TTL_SEC;
        const cfToken = env.SESSION_SIGNING_SECRET
          ? await signCfSessionToken({ uid: data.uid, exp: expSec, r: elevated ? 1 : 0 }, env.SESSION_SIGNING_SECRET)
          : "";
        return Response.json({ ok: true, uid: data.uid, sandbox: elevated, crown: elevated, cfToken, profile: data.profile }, { headers });
      }

      if (url.pathname === "/auth/recover") {
        const res = await authStub.fetch("https://internal/__auth/recover", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: body.username || "",
            recoveryCode: body.recoveryCode || "",
            newPassword: body.newPassword || ""
          })
        });
        const data = await res.json();
        return Response.json(data, { status: res.status, headers });
      }

      // Authenticated Security Routes (/auth/security/*)
      if (url.pathname.startsWith("/auth/security/")) {
        const authHeader = request.headers.get("Authorization") || "";
        const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
        const session = env.SESSION_SIGNING_SECRET
          ? await verifyCfSessionToken(token, env.SESSION_SIGNING_SECRET)
          : null;
        if (!session || typeof session.uid !== "string" || session.uid.length < 4) {
          return Response.json({ ok: false, error: "unauthorized" }, { status: 401, headers });
        }
        if (url.pathname === "/auth/security/email") {
          let emailToSave = String(body.email || "").trim().toLowerCase();
          let emailVerified = false;
          if (body.firebaseIdToken) {
            const projectId = String(env.FIREBASE_PROJECT_ID || "").trim();
            const verified = await verifyFirebaseIdToken(body.firebaseIdToken, projectId);
            if (verified.ok && verified.email) {
              emailToSave = verified.email;
              emailVerified = true;
            }
          }
          const res = await authStub.fetch("https://internal/__auth/security/email", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ uid: session.uid, email: emailToSave, emailVerified })
          });
          const data = await res.json();
          if (!data || !data.ok) return Response.json(data, { status: res.status, headers });
          let emailSent = false;
          if (!data.emailVerified && data.verifyToken) {
            const verifyUrl = `${url.origin}/auth/verify-email?token=${encodeURIComponent(data.verifyToken)}`;
            const sendRes = await sendRecoveryEmailViaResend(env, data.recoveryEmail, data.username, verifyUrl);
            emailSent = Boolean(sendRes && sendRes.sent);
          }
          const elevated = Boolean(data.emailVerified && isElevatedEmail(data.recoveryEmail, env));
          const expSec = Math.floor(Date.now() / 1000) + CF_SESSION_TTL_SEC;
          const cfToken = env.SESSION_SIGNING_SECRET
            ? await signCfSessionToken({ uid: session.uid, exp: expSec, r: elevated ? 1 : 0 }, env.SESSION_SIGNING_SECRET)
            : token;
          return Response.json({
            ok: true,
            recoveryEmail: data.recoveryEmail,
            emailVerified: Boolean(data.emailVerified),
            pendingVerification: !data.emailVerified,
            emailSent,
            message: data.message,
            sandbox: elevated,
            crown: elevated,
            cfToken
          }, { headers });
        }
        if (url.pathname === "/auth/security/password") {
          const res = await authStub.fetch("https://internal/__auth/security/password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ uid: session.uid, currentPassword: body.currentPassword || "", newPassword: body.newPassword || "" })
          });
          const data = await res.json();
          return Response.json(data, { status: res.status, headers });
        }
        if (url.pathname === "/auth/security/recovery-codes") {
          const res = await authStub.fetch("https://internal/__auth/security/recovery-codes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ uid: session.uid })
          });
          const data = await res.json();
          return Response.json(data, { status: res.status, headers });
        }
      }
      return Response.json({ ok: false, error: "Not found" }, { status: 404, headers });
    }

    // Authenticated Cloudflare Social API (replaces Cloud Firestore 100%)
    if (url.pathname.startsWith("/social/")) {
      const origin = request.headers.get("Origin") || "";
      if (!isAllowedOrigin(origin, env)) {
        return Response.json({ ok: false, error: "Forbidden origin" }, { status: 403, headers });
      }
      const authHeader = request.headers.get("Authorization") || "";
      const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
      const token = bearer || (url.pathname === "/social/presence" ? (url.searchParams.get("token") || "") : "");
      const session = env.SESSION_SIGNING_SECRET
        ? await verifyCfSessionToken(token, env.SESSION_SIGNING_SECRET)
        : null;
      if (!session || typeof session.uid !== "string" || session.uid.length < 4) {
        return Response.json({ ok: false, error: "unauthorized" }, { status: 401, headers });
      }
      const authStub = env.MATCH_ROOMS.getByName(AUTH_STORE_DO_NAME);
      if (url.pathname === "/social/sync" && request.method === "GET") {
        const res = await authStub.fetch(`https://internal/__social/sync?uid=${encodeURIComponent(session.uid)}`);
        const data = await res.json();
        return Response.json(data, { status: res.status, headers });
      }
      if (request.method !== "POST") {
        return Response.json(
          { ok: false, error: "Method not allowed" },
          { status: 405, headers: { ...headers, Allow: "GET, POST, OPTIONS" } }
        );
      }
      const rawBody = await request.text();
      if (rawBody.length > MAX_AUTH_BODY_BYTES) {
        return Response.json({ ok: false, error: "Payload too large" }, { status: 413, headers });
      }
      let body = {};
      if (rawBody) {
        try { body = JSON.parse(rawBody); } catch {
          return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400, headers });
        }
      }
      const subPath = url.pathname.slice("/social/".length);
      const allowedSub = new Set(["username", "friend-request", "friend-respond", "room-invite", "invite-respond", "presence"]);
      if (!allowedSub.has(subPath)) {
        return Response.json({ ok: false, error: "Not found" }, { status: 404, headers });
      }
      const res = await authStub.fetch(`https://internal/__social/${subPath}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, uid: session.uid })
      });
      const data = await res.json();
      return Response.json(data, { status: res.status, headers });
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
          social: "cloudflare-sqlite-durable-object",
          anticheat: "v7.5-fly-speed-bounds-ban",
          auth: "cloudflare-native-v8",
          freeTierOptimized: true,
          maxPlayersPerRoom: Number(env.MAX_PLAYERS_PER_ROOM || 8),
          maxSpectatorsPerRoom: 8,
          tickRateHz: Number(env.TICK_RATE_HZ || 15),
          version: "8.1.0"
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
