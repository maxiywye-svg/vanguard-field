/**
 * Servicio Social y de Cuentas (100% Cloudflare Durable Objects SQLite + Verificación de Correo)
 * - Toda la base de datos social (perfiles, nombres únicos, códigos VF-XXXXXX, amigos,
 *   solicitudes, invitaciones a sala y presencia en vivo) corre exclusivamente en Cloudflare SQLite.
 * - No carga ni usa Cloud Firestore (ahorra ~350 KB de descarga y elimina límites de Firestore).
 * - Usa verificación criptográfica RS256 + sesiones firmadas HMAC-SHA256 en Cloudflare Workers.
 * - No contiene claves ni datos sensibles en el código fuente.
 */

const LS_LOCAL_KEY = 'vf_social_local_v1';
const LS_ACCOUNTS_KEY = 'vf_saved_accounts_v1';
const USERNAME_RE = /^[A-Za-z0-9_-]{3,16}$/;
const FRIEND_CODE_RE = /^VF-[A-Z0-9]{6}$/;

function makeCode(prefix = 'VF-', len = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = prefix;
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function makeRoomCode() {
  return makeCode('VF-', 4);
}

function cleanUsername(raw) {
  return String(raw || '')
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '')
    .slice(0, 16);
}

export class SocialService {
  constructor() {
    this.cloudEnabled = false;
    this._fb = null;
    this._auth = null;
    this._listeners = new Set();

    this.user = null;
    this.savedAccounts = this._loadSavedAccounts();
    this.friends = [];
    this.incomingRequests = [];
    this.outgoingRequests = [];
    this.roomInvites = [];
    this.activeRoom = null;
    this.pendingVerificationEmail = '';
    this._pendingRegName = '';
    this._cfBase = '';
    this._cfSession = null; // { uid, sandbox, crown, cfToken }
    this._syncTimer = null;
    this._syncInFlight = false;
    this._localState = this._loadLocalState();
    this._hydrateFromLocal();

    window.addEventListener('beforeunload', () => {
      if (this.user && !this.user.isLocal && this._cfBase && this._cfSession && this._cfSession.cfToken) {
        try {
          const url = `${this._cfBase}/social/presence?token=${encodeURIComponent(this._cfSession.cfToken)}`;
          navigator.sendBeacon(url, JSON.stringify({ status: 'offline', currentMatch: null }));
        } catch { /* ignore */ }
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this._cfSession && this._cfSession.cfToken) {
        this._syncFromCloudflare().catch(() => {});
      }
    });
  }

  hasSandboxAccess() {
    return Boolean(
      this.cloudEnabled
      && this.user
      && !this.user.isLocal
      && this._cfSession
      && this._cfSession.sandbox === true
      && this._cfSession.uid === this.user.uid
    );
  }

  hasCrownBadge() {
    return Boolean(
      this.cloudEnabled
      && this.user
      && !this.user.isLocal
      && this._cfSession
      && this._cfSession.crown === true
      && this._cfSession.uid === this.user.uid
    );
  }

  getCfSessionToken() {
    if (!this.cloudEnabled || !this.user || this.user.isLocal || !this._cfSession) return '';
    if (this._cfSession.uid !== this.user.uid) return '';
    return this._cfSession.cfToken || '';
  }

  async _getCfBase() {
    if (this._cfBase) return this._cfBase;
    try {
      const res = await fetch('/api/mp-config', { cache: 'no-store' });
      if (!res.ok) return '';
      const data = await res.json();
      if (data && data.configured && data.endpoint) {
        this._cfBase = String(data.endpoint)
          .replace(/^wss:\/\//i, 'https://')
          .replace(/^ws:\/\//i, 'https://')
          .replace(/\/$/, '');
      }
    } catch { /* ignore */ }
    return this._cfBase;
  }

  async _cfFetch(path, method = 'GET', bodyObj = null) {
    const base = await this._getCfBase();
    const token = this._cfSession && this._cfSession.cfToken ? this._cfSession.cfToken : '';
    if (!base || !token) return { ok: false, error: 'no_session' };
    try {
      const opts = {
        method,
        headers: { Authorization: `Bearer ${token}` }
      };
      if (bodyObj !== null && method === 'POST') {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify(bodyObj);
      }
      const res = await fetch(`${base}${path}`, opts);
      const data = await res.json().catch(() => ({ ok: false }));
      if (res.status === 401 && this._auth && this._auth.currentUser && this._auth.currentUser.emailVerified) {
        // Refresh Cloudflare session token once if expired
        const refreshed = await this._verifyWithCloudflare(this._auth.currentUser);
        if (refreshed && refreshed.cfToken) {
          opts.headers.Authorization = `Bearer ${refreshed.cfToken}`;
          const retry = await fetch(`${base}${path}`, opts);
          return await retry.json().catch(() => ({ ok: false }));
        }
      }
      return data;
    } catch {
      return { ok: false, error: 'network_error' };
    }
  }

  async _verifyWithCloudflare(fbUser, preferredName = '') {
    if (!fbUser || !fbUser.emailVerified) {
      this._cfSession = null;
      return null;
    }
    const base = await this._getCfBase();
    if (!base) {
      this._cfSession = null;
      return null;
    }
    try {
      const existing = this.savedAccounts.find((a) => a.uid === fbUser.uid);
      const idToken = await fbUser.getIdToken(true);
      const res = await fetch(`${base}/auth/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken,
          username: preferredName || (this.user && this.user.username) || (existing && existing.username) || fbUser.displayName || '',
          friendCode: (this.user && this.user.friendCode) || (existing && existing.friendCode) || ''
        })
      });
      if (!res.ok) {
        this._cfSession = null;
        return null;
      }
      const data = await res.json();
      if (!data || !data.ok) {
        this._cfSession = null;
        return null;
      }
      this._cfSession = {
        uid: data.uid || fbUser.uid,
        sandbox: Boolean(data.sandbox),
        crown: Boolean(data.crown),
        cfToken: typeof data.cfToken === 'string' ? data.cfToken : ''
      };
      const prof = data.profile || {};
      this.user = {
        uid: fbUser.uid,
        username: prof.username || cleanUsername(preferredName || fbUser.displayName || '') || `Op${fbUser.uid.slice(0, 5)}`,
        friendCode: prof.friendCode || (existing && existing.friendCode) || makeCode('VF-', 6),
        email: fbUser.email || '',
        status: prof.status || 'online',
        currentMatch: prof.currentMatch || null,
        isLocal: false
      };
      this._upsertSavedAccount(this.user);
      this._emit();
      return this._cfSession;
    } catch {
      this._cfSession = null;
      return null;
    }
  }

  async _syncFromCloudflare() {
    if (this._syncInFlight || !this._cfSession || !this._cfSession.cfToken || document.hidden) return;
    this._syncInFlight = true;
    try {
      const data = await this._cfFetch('/social/sync', 'GET');
      if (data && data.ok) {
        if (data.profile && this.user && this.user.uid === data.profile.uid) {
          this.user.username = data.profile.username || this.user.username;
          this.user.friendCode = data.profile.friendCode || this.user.friendCode;
          this.user.status = data.profile.status || this.user.status;
          this.user.currentMatch = data.profile.currentMatch || null;
          this._upsertSavedAccount(this.user);
        }
        this.friends = Array.isArray(data.friends) ? data.friends : [];
        this.incomingRequests = Array.isArray(data.incomingRequests) ? data.incomingRequests : [];
        this.outgoingRequests = Array.isArray(data.outgoingRequests) ? data.outgoingRequests : [];
        this.roomInvites = Array.isArray(data.roomInvites) ? data.roomInvites : [];
        this._emit();
      }
    } finally {
      this._syncInFlight = false;
    }
  }

  _startCloudSyncLoop() {
    this._stopCloudSyncLoop();
    const tick = () => {
      if (!this._cfSession || !this._cfSession.cfToken) return;
      const socialEl = document.getElementById('social-screen');
      const isSocialOpen = Boolean(socialEl && !socialEl.hidden);
      const nextMs = isSocialOpen ? 5000 : 15000;
      this._syncFromCloudflare().catch(() => {});
      this._syncTimer = setTimeout(tick, nextMs);
    };
    this._syncTimer = setTimeout(tick, 1200);
  }

  _stopCloudSyncLoop() {
    if (this._syncTimer) {
      clearTimeout(this._syncTimer);
      this._syncTimer = null;
    }
  }

  _loadSavedAccounts() {
    try {
      const raw = localStorage.getItem(LS_ACCOUNTS_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr
        .filter((a) => a && typeof a.uid === 'string' && typeof a.username === 'string')
        .map((a) => ({
          uid: a.uid.slice(0, 64),
          username: cleanUsername(a.username) || 'Operador',
          friendCode: FRIEND_CODE_RE.test(a.friendCode || '') ? a.friendCode : makeCode('VF-', 6),
          email: typeof a.email === 'string' ? a.email.slice(0, 80) : ''
        }))
        .slice(0, 8);
    } catch {
      return [];
    }
  }

  _saveAccounts() {
    try {
      localStorage.setItem(LS_ACCOUNTS_KEY, JSON.stringify(this.savedAccounts.slice(0, 8)));
    } catch { /* ignore */ }
  }

  _upsertSavedAccount(acc) {
    if (!acc || !acc.uid) return;
    const entry = {
      uid: acc.uid,
      username: cleanUsername(acc.username) || 'Operador',
      friendCode: FRIEND_CODE_RE.test(acc.friendCode || '') ? acc.friendCode : makeCode('VF-', 6),
      email: acc.email || ''
    };
    const idx = this.savedAccounts.findIndex((a) => a.uid === entry.uid);
    if (idx >= 0) this.savedAccounts[idx] = entry;
    else this.savedAccounts.unshift(entry);
    this.savedAccounts = this.savedAccounts.slice(0, 8);
    this._saveAccounts();
  }

  _loadLocalState() {
    try {
      const raw = localStorage.getItem(LS_LOCAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.user && parsed.user.uid) return parsed;
      }
    } catch { /* ignore */ }
    const uid = `local_${Math.random().toString(36).slice(2, 10)}`;
    const code = makeCode('VF-', 6);
    const fresh = {
      user: {
        uid,
        username: 'Operador',
        friendCode: code,
        email: '',
        status: 'online',
        currentMatch: null,
        isLocal: true
      },
      friends: [],
      incomingRequests: [],
      outgoingRequests: [],
      roomInvites: []
    };
    this._saveLocalState(fresh);
    return fresh;
  }

  _saveLocalState(st = this._localState) {
    try {
      localStorage.setItem(LS_LOCAL_KEY, JSON.stringify(st));
    } catch { /* ignore */ }
  }

  _hydrateFromLocal() {
    if (this.cloudEnabled) return;
    this.user = Object.assign({}, this._localState.user);
    this.friends = Array.isArray(this._localState.friends) ? this._localState.friends.slice() : [];
    this.incomingRequests = Array.isArray(this._localState.incomingRequests) ? this._localState.incomingRequests.slice() : [];
    this.outgoingRequests = Array.isArray(this._localState.outgoingRequests) ? this._localState.outgoingRequests.slice() : [];
    this.roomInvites = Array.isArray(this._localState.roomInvites) ? this._localState.roomInvites.slice() : [];
    this._upsertSavedAccount(this.user);
  }

  subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    this._listeners.add(listener);
    listener(this.getSnapshot());
    return () => this._listeners.delete(listener);
  }

  _emit() {
    const snap = this.getSnapshot();
    this._listeners.forEach((fn) => {
      try { fn(snap); } catch { /* ignore */ }
    });
  }

  getSnapshot() {
    return {
      cloudEnabled: this.cloudEnabled,
      user: this.user ? Object.assign({}, this.user) : null,
      savedAccounts: this.savedAccounts.slice(),
      friends: this.friends.slice(),
      incomingRequests: this.incomingRequests.slice(),
      outgoingRequests: this.outgoingRequests.slice(),
      roomInvites: this.roomInvites.slice(),
      activeRoom: this.activeRoom,
      pendingVerificationEmail: this.pendingVerificationEmail || '',
      hasSandbox: this.hasSandboxAccess()
    };
  }

  getNotificationCount() {
    return (this.incomingRequests ? this.incomingRequests.length : 0)
      + (this.roomInvites ? this.roomInvites.length : 0);
  }

  async init() {
    try {
      const [cfgRes, cfBase] = await Promise.all([
        fetch('/api/firebase-config', { cache: 'no-store' }),
        this._getCfBase()
      ]);
      if (!cfgRes.ok || !cfBase) {
        this._emit();
        return;
      }
      const data = await cfgRes.json();
      if (!data || !data.configured || !data.config) {
        this._emit();
        return;
      }

      // Lightweight auth-only import (ZERO Firestore SDK downloaded!)
      const [appMod, authMod] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js')
      ]);

      const app = appMod.initializeApp(data.config);
      this._auth = authMod.getAuth(app);
      this._fb = { appMod, authMod };
      this.cloudEnabled = true;

      authMod.onAuthStateChanged(this._auth, async (fbUser) => {
        this._stopCloudSyncLoop();
        this._cfSession = null;
        if (!fbUser) {
          this.user = null;
          this.pendingVerificationEmail = '';
          this.friends = [];
          this.incomingRequests = [];
          this.outgoingRequests = [];
          this.roomInvites = [];
          this._emit();
          return;
        }
        try { await fbUser.reload(); } catch { /* ignore transient offline */ }
        // Anti-fraud gate: reject any account whose real email has not been verified
        if (!fbUser.emailVerified) {
          this.user = null;
          this.pendingVerificationEmail = fbUser.email || '';
          this.friends = [];
          this.incomingRequests = [];
          this.outgoingRequests = [];
          this.roomInvites = [];
          this._emit();
          return;
        }
        this.pendingVerificationEmail = '';
        const preferred = this._pendingRegName || '';
        this._pendingRegName = '';
        const session = await this._verifyWithCloudflare(fbUser, preferred);
        if (session && session.cfToken) {
          await this._syncFromCloudflare();
          this._startCloudSyncLoop();
        }
      });
    } catch {
      this.cloudEnabled = false;
      this._hydrateFromLocal();
    }
    this._emit();
  }

  _mapAuthError(err, isSignup = false) {
    const code = String((err && err.code) || '');
    if (code === 'auth/email-already-in-use') return 'Ese correo ya está registrado. Usa INICIAR SESIÓN.';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') return 'Correo o contraseña incorrectos.';
    if (code === 'auth/invalid-email') return 'El formato del correo no es válido.';
    if (code === 'auth/weak-password') return 'La contraseña debe tener al menos 6 caracteres.';
    if (code === 'auth/operation-not-allowed') return 'El registro por correo no está habilitado.';
    if (code === 'auth/unauthorized-domain') return 'Este dominio no está autorizado.';
    if (code === 'auth/too-many-requests') return 'Demasiados intentos. Espera un momento e intenta de nuevo.';
    if (code === 'auth/network-request-failed') return 'Error de red. Revisa tu conexión.';
    return isSignup ? 'No se pudo crear la cuenta. Revisa tus datos.' : 'No se pudo iniciar sesión. Verifica tus datos.';
  }

  async signIn(email, password) {
    const cleanEmail = String(email || '').trim();
    const cleanPass = String(password || '');
    if (!cleanEmail || !cleanPass) {
      return { ok: false, message: 'Completa correo y contraseña.' };
    }
    if (!this.cloudEnabled) {
      return { ok: false, message: 'El inicio de sesión requiere conexión al servidor de verificación de correo.' };
    }
    try {
      const cred = await this._fb.authMod.signInWithEmailAndPassword(this._auth, cleanEmail, cleanPass);
      try { await cred.user.reload(); } catch { /* ignore */ }
      if (!cred.user.emailVerified) {
        this.user = null;
        this._cfSession = null;
        this.pendingVerificationEmail = cred.user.email || cleanEmail;
        this._emit();
        return {
          ok: false,
          needsVerification: true,
          message: 'Debes verificar tu correo real desde el enlace enviado a tu bandeja de entrada antes de iniciar sesión.'
        };
      }
      this.pendingVerificationEmail = '';
      const session = await this._verifyWithCloudflare(cred.user);
      if (session && session.cfToken) {
        await this._syncFromCloudflare();
        this._startCloudSyncLoop();
      }
      return { ok: true, message: 'Sesión iniciada.' };
    } catch (err) {
      return { ok: false, message: this._mapAuthError(err, false) };
    }
  }

  async registerAccount(email, password, usernameRaw) {
    const cleanEmail = String(email || '').trim();
    const cleanPass = String(password || '');
    const username = cleanUsername(usernameRaw);
    if (!USERNAME_RE.test(username)) {
      return { ok: false, message: 'El usuario debe tener 3 a 16 letras, números, _ o -.' };
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      return { ok: false, message: 'Ingresa un correo electrónico real y válido.' };
    }
    if (cleanPass.length < 6) {
      return { ok: false, message: 'La contraseña debe tener al menos 6 caracteres.' };
    }
    if (!this.cloudEnabled) {
      return { ok: false, message: 'El registro requiere conexión al servidor de verificación de correo.' };
    }
    try {
      this._pendingRegName = username;
      const cred = await this._fb.authMod.createUserWithEmailAndPassword(this._auth, cleanEmail, cleanPass);
      if (this._fb.authMod.updateProfile) {
        await this._fb.authMod.updateProfile(cred.user, { displayName: username }).catch(() => {});
      }
      if (this._fb.authMod.sendEmailVerification) {
        await this._fb.authMod.sendEmailVerification(cred.user);
      }
      this.user = null;
      this._cfSession = null;
      this.pendingVerificationEmail = cleanEmail;
      this._emit();
      return {
        ok: true,
        needsVerification: true,
        message: 'Te enviamos un correo de verificación. Abre el enlace en tu bandeja de entrada y luego presiona "YA VERIFIQUÉ".'
      };
    } catch (err) {
      this._pendingRegName = '';
      return { ok: false, message: this._mapAuthError(err, true) };
    }
  }

  async resendVerificationEmail() {
    if (!this.cloudEnabled || !this._auth || !this._auth.currentUser) {
      return { ok: false, message: 'Inicia sesión primero con tu correo y contraseña para reenviar el enlace.' };
    }
    try {
      if (this._fb.authMod.sendEmailVerification) {
        await this._fb.authMod.sendEmailVerification(this._auth.currentUser);
      }
      return { ok: true, message: 'Enlace de verificación reenviado. Revisa tu bandeja de entrada y spam.' };
    } catch (err) {
      return { ok: false, message: this._mapAuthError(err, false) };
    }
  }

  async checkEmailVerified() {
    if (!this.cloudEnabled || !this._auth || !this._auth.currentUser) {
      return { ok: false, message: 'Inicia sesión con tu correo y contraseña.' };
    }
    try {
      const fbUser = this._auth.currentUser;
      await fbUser.reload();
      if (!fbUser.emailVerified) {
        return { ok: false, message: 'Tu correo aún no aparece verificado. Abre el enlace enviado a tu correo.' };
      }
      this.pendingVerificationEmail = '';
      const preferred = this._pendingRegName || fbUser.displayName || '';
      this._pendingRegName = '';
      const session = await this._verifyWithCloudflare(fbUser, preferred);
      if (session && session.cfToken) {
        await this._syncFromCloudflare();
        this._startCloudSyncLoop();
      }
      return { ok: true, message: '¡Correo verificado! Sesión activada.' };
    } catch {
      return { ok: false, message: 'No se pudo comprobar la verificación. Intenta de nuevo.' };
    }
  }

  async updateUsername(usernameRaw) {
    const username = cleanUsername(usernameRaw);
    if (!USERNAME_RE.test(username)) {
      return { ok: false, message: 'El usuario debe tener 3 a 16 caracteres (letras, números, _ o -).' };
    }
    if (!this.user) {
      return { ok: false, message: 'Primero inicia sesión.' };
    }
    if (!this.cloudEnabled || this.user.isLocal) {
      this.user.username = username;
      if (this._localState && this._localState.user) {
        this._localState.user.username = username;
        this._saveLocalState();
      }
      this._upsertSavedAccount(this.user);
      this._emit();
      return { ok: true, message: `Usuario actualizado: ${username}` };
    }
    const res = await this._cfFetch('/social/username', 'POST', { username });
    if (res && res.ok) {
      this.user.username = res.username || username;
      this._upsertSavedAccount(this.user);
      this._emit();
      return { ok: true, message: res.message || `Usuario actualizado: ${username}` };
    }
    return { ok: false, message: (res && res.message) || 'No se pudo actualizar el nombre.' };
  }

  switchAccount(uid) {
    const acc = this.savedAccounts.find((a) => a.uid === uid);
    if (!acc) return { ok: false, message: 'Cuenta no encontrada.' };
    if (!this.cloudEnabled) {
      this._localState.user = {
        uid: acc.uid,
        username: acc.username,
        friendCode: acc.friendCode,
        email: acc.email || '',
        status: 'online',
        currentMatch: null,
        isLocal: true
      };
      this._saveLocalState();
      this._hydrateFromLocal();
      this._emit();
      return { ok: true, message: `Cuenta activa: ${acc.username}` };
    }
    return { ok: true, email: acc.email || '', message: 'Ingresa la contraseña para cambiar de cuenta.' };
  }

  async signOut() {
    this._stopCloudSyncLoop();
    if (this.cloudEnabled && this._cfSession && this._cfSession.cfToken) {
      await this.setPresence('offline', null);
    }
    this._cfSession = null;
    this.pendingVerificationEmail = '';
    if (this.cloudEnabled && this._auth) {
      await this._fb.authMod.signOut(this._auth).catch(() => {});
    } else {
      const uid = `local_${Math.random().toString(36).slice(2, 10)}`;
      this._localState.user = {
        uid,
        username: 'Operador',
        friendCode: makeCode('VF-', 6),
        email: '',
        status: 'online',
        currentMatch: null,
        isLocal: true
      };
      this._saveLocalState();
      this._hydrateFromLocal();
      this._emit();
    }
  }

  async sendFriendRequest(queryRaw) {
    const q = String(queryRaw || '').trim();
    if (!q) return { ok: false, message: 'Escribe un ID VF-XXXXXX o un usuario.' };
    if (!this.user) return { ok: false, message: 'Inicia sesión primero.' };

    const upper = q.toUpperCase();
    const isCode = FRIEND_CODE_RE.test(upper);

    if (!this.cloudEnabled || this.user.isLocal) {
      if (upper === this.user.friendCode || q.toLowerCase() === this.user.username.toLowerCase()) {
        return { ok: false, message: 'No puedes agregarte a ti mismo.' };
      }
      const targetName = isCode ? `Jugador_${upper.slice(3, 7)}` : cleanUsername(q);
      if (!targetName || targetName.length < 3) {
        return { ok: false, message: 'ID o nombre no válido.' };
      }
      const targetCode = isCode ? upper : makeCode('VF-', 6);
      const req = {
        id: `local_req_${Date.now()}`,
        fromUid: this.user.uid,
        fromName: this.user.username,
        fromCode: this.user.friendCode,
        toUid: `peer_${targetCode}`,
        toName: targetName,
        toCode: targetCode,
        status: 'pending'
      };
      this._localState.outgoingRequests = [req, ...(this._localState.outgoingRequests || [])].slice(0, 12);
      this._saveLocalState();
      this._hydrateFromLocal();
      this._emit();
      return { ok: true, message: `Solicitud guardada para ${targetName}.` };
    }

    const res = await this._cfFetch('/social/friend-request', 'POST', { query: q });
    if (res && res.ok) {
      await this._syncFromCloudflare();
      return { ok: true, message: res.message || 'Solicitud enviada.' };
    }
    return { ok: false, message: (res && res.message) || 'No se pudo enviar la solicitud.' };
  }

  async respondFriendRequest(reqId, accept) {
    if (!this.user) return { ok: false, message: 'Inicia sesión primero.' };
    if (!this.cloudEnabled || this.user.isLocal) {
      const req = (this._localState.incomingRequests || []).find((r) => r.id === reqId);
      this._localState.incomingRequests = (this._localState.incomingRequests || []).filter((r) => r.id !== reqId);
      if (accept && req) {
        this._localState.friends = [{
          uid: req.fromUid,
          username: req.fromName,
          friendCode: req.fromCode,
          status: 'online',
          currentMatch: null
        }, ...(this._localState.friends || [])];
      }
      this._saveLocalState();
      this._hydrateFromLocal();
      this._emit();
      return { ok: true, message: accept ? 'Amigo agregado.' : 'Solicitud rechazada.' };
    }
    const res = await this._cfFetch('/social/friend-respond', 'POST', { reqId, accept: Boolean(accept) });
    if (res && res.ok) {
      await this._syncFromCloudflare();
      return { ok: true, message: res.message || (accept ? 'Amigo agregado.' : 'Solicitud rechazada.') };
    }
    return { ok: false, message: (res && res.message) || 'No se pudo procesar la solicitud.' };
  }

  async sendRoomInvite(friendUid, roomInfo = {}) {
    if (!this.user) return { ok: false, message: 'Inicia sesión primero.' };
    const roomCode = (roomInfo.roomCode || this.activeRoom || makeRoomCode()).toUpperCase().slice(0, 16);
    this.activeRoom = roomCode;
    const payload = {
      roomCode,
      mapId: String(roomInfo.mapId || 'de_polvo').slice(0, 24),
      mapTitle: String(roomInfo.mapTitle || 'Polvo').slice(0, 24),
      mode: roomInfo.mode === 'ffa' ? 'ffa' : 'tdm'
    };

    if (!this.cloudEnabled || this.user.isLocal) {
      this._emit();
      return { ok: true, roomCode, message: `Invitación preparada para sala ${roomCode}.` };
    }
    const res = await this._cfFetch('/social/room-invite', 'POST', { friendUid, roomInfo: payload });
    if (res && res.ok) {
      return { ok: true, roomCode: res.roomCode || roomCode, message: res.message || `Invitación enviada (sala ${roomCode}).` };
    }
    return { ok: false, message: (res && res.message) || 'No se pudo enviar la invitación.' };
  }

  async respondRoomInvite(inviteId, accept) {
    const inv = this.roomInvites.find((i) => i.id === inviteId);
    if (!this.cloudEnabled || !this.user || this.user.isLocal) {
      this._localState.roomInvites = (this._localState.roomInvites || []).filter((i) => i.id !== inviteId);
      if (accept && inv) this.activeRoom = inv.roomCode;
      this._saveLocalState();
      this._hydrateFromLocal();
      this._emit();
      return { ok: true, invite: inv };
    }
    const res = await this._cfFetch('/social/invite-respond', 'POST', { inviteId, accept: Boolean(accept) });
    if (res && res.ok) {
      const target = res.invite || inv;
      if (accept && target) this.activeRoom = target.roomCode;
      await this._syncFromCloudflare();
      return { ok: true, invite: target };
    }
    return { ok: false, message: (res && res.message) || 'No se pudo actualizar la invitación.' };
  }

  async setPresence(status, matchInfo) {
    const safeStatus = (status === 'online' || status === 'in_match' || status === 'offline') ? status : 'online';
    const cleanMatch = matchInfo && safeStatus === 'in_match' ? {
      mode: String(matchInfo.mode || 'tdm').slice(0, 12),
      mapId: String(matchInfo.mapId || 'de_polvo').slice(0, 24),
      mapTitle: String(matchInfo.mapTitle || 'Polvo').slice(0, 24),
      roomCode: String(matchInfo.roomCode || this.activeRoom || '').slice(0, 16)
    } : null;

    if (!this.user) return;
    this.user.status = safeStatus;
    this.user.currentMatch = cleanMatch;

    if (!this.cloudEnabled || this.user.isLocal) {
      if (this._localState && this._localState.user) {
        this._localState.user.status = safeStatus;
        this._localState.user.currentMatch = cleanMatch;
        this._saveLocalState();
      }
      return;
    }
    await this._cfFetch('/social/presence', 'POST', { status: safeStatus, currentMatch: cleanMatch }).catch(() => {});
  }
}
