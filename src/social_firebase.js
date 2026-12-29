/**
 * Servicio Social, Cuentas y Seguridad V8 (100% Cloudflare Durable Objects SQLite)
 * - Registro instantáneo con Usuario único + Contraseña (PBKDF2-SHA256 en Cloudflare).
 * - Límite estricto de 2 cuentas por dispositivo/conexión (validado en servidor y cliente).
 * - Panel de Seguridad: correo de recuperación, restablecimiento de contraseña y 6 códigos de recuperación.
 * - No carga ningún SDK de Firebase al iniciar (solo verificación opcional de correo bajo demanda).
 */

const LS_SESSION_KEY = 'vf_cf_session_v8';
const LS_DEVICE_KEY = 'vf_device_id_v8';
const LS_CREATED_KEY = 'vf_created_accounts_v8';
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

function getOrCreateDeviceId() {
  try {
    let id = localStorage.getItem(LS_DEVICE_KEY);
    if (id && /^[A-Za-z0-9_-]{8,40}$/.test(id)) return id;
    const rnd = new Uint8Array(12);
    crypto.getRandomValues(rnd);
    id = 'dv_' + Array.from(rnd, (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(LS_DEVICE_KEY, id);
    return id;
  } catch {
    return 'dv_fallback_001';
  }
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
    this._cfBase = '';
    this._cfSession = null; // { uid, sandbox, crown, cfToken }
    this._deviceId = getOrCreateDeviceId();
    this._syncTimer = null;
    this._syncInFlight = false;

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

  getCreatedAccountsCount() {
    try {
      const raw = localStorage.getItem(LS_CREATED_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.length : 0;
    } catch {
      return 0;
    }
  }

  _recordCreatedAccount(uid) {
    try {
      const raw = localStorage.getItem(LS_CREATED_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      const set = new Set(Array.isArray(arr) ? arr : []);
      if (uid) set.add(uid);
      localStorage.setItem(LS_CREATED_KEY, JSON.stringify(Array.from(set).slice(0, 4)));
    } catch { /* ignore */ }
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

  _saveSessionToken(token) {
    try {
      if (token) localStorage.setItem(LS_SESSION_KEY, token);
      else localStorage.removeItem(LS_SESSION_KEY);
    } catch { /* ignore */ }
  }

  _loadSessionToken() {
    try {
      return localStorage.getItem(LS_SESSION_KEY) || '';
    } catch {
      return '';
    }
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

  async _ensureLazyFirebaseAuth() {
    if (this._auth && this._fb) return true;
    try {
      const cfgRes = await fetch('/api/firebase-config', { cache: 'no-store' });
      if (!cfgRes.ok) return false;
      const data = await cfgRes.json();
      if (!data || !data.configured || !data.config) return false;
      const [appMod, authMod] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js')
      ]);
      const app = appMod.getApps && appMod.getApps().length ? appMod.getApps()[0] : appMod.initializeApp(data.config);
      this._auth = authMod.getAuth(app);
      this._fb = { appMod, authMod };
      return true;
    } catch {
      return false;
    }
  }

  async _cfFetch(path, method = 'GET', bodyObj = null, overrideToken = '') {
    const base = await this._getCfBase();
    const token = overrideToken || (this._cfSession && this._cfSession.cfToken ? this._cfSession.cfToken : '');
    if (!base) return { ok: false, error: 'no_server' };
    try {
      const opts = { method, headers: {} };
      if (token) opts.headers.Authorization = `Bearer ${token}`;
      if (bodyObj !== null && method === 'POST') {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify(bodyObj);
      }
      const res = await fetch(`${base}${path}`, opts);
      const data = await res.json().catch(() => ({ ok: false }));
      return { ...data, _status: res.status };
    } catch {
      return { ok: false, error: 'network_error', message: 'Error de red. Revisa tu conexión.' };
    }
  }

  _applyAuthPayload(data) {
    if (!data || !data.ok || !data.cfToken) return false;
    this._cfSession = {
      uid: data.uid,
      sandbox: Boolean(data.sandbox),
      crown: Boolean(data.crown),
      cfToken: data.cfToken
    };
    this._saveSessionToken(data.cfToken);
    const prof = data.profile || {};
    this.user = {
      uid: data.uid,
      username: prof.username || 'Operador',
      friendCode: prof.friendCode || makeCode('VF-', 6),
      email: prof.recoveryEmail || '',
      recoveryEmail: prof.recoveryEmail || '',
      emailVerified: Boolean(prof.emailVerified),
      recoveryCodesLeft: Number(prof.recoveryCodesLeft || 0),
      status: prof.status || 'online',
      currentMatch: prof.currentMatch || null,
      isLocal: false
    };
    this._upsertSavedAccount(this.user);
    this._emit();
    return true;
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
      } else if (data && data._status === 401) {
        this._cfSession = null;
        this._saveSessionToken('');
        this.user = null;
        this._stopCloudSyncLoop();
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
        .slice(0, 2);
    } catch {
      return [];
    }
  }

  _saveAccounts() {
    try {
      localStorage.setItem(LS_ACCOUNTS_KEY, JSON.stringify(this.savedAccounts.slice(0, 2)));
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
    this.savedAccounts = this.savedAccounts.slice(0, 2);
    this._saveAccounts();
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
      createdAccountsCount: this.getCreatedAccountsCount(),
      hasSandbox: this.hasSandboxAccess()
    };
  }

  getNotificationCount() {
    return (this.incomingRequests ? this.incomingRequests.length : 0)
      + (this.roomInvites ? this.roomInvites.length : 0);
  }

  async init() {
    try {
      const cfBase = await this._getCfBase();
      if (!cfBase) {
        this._emit();
        return;
      }
      this.cloudEnabled = true;
      const savedToken = this._loadSessionToken();
      if (savedToken) {
        const me = await this._cfFetch('/auth/me', 'GET', null, savedToken);
        if (me && me.ok && this._applyAuthPayload(me)) {
          await this._syncFromCloudflare();
          this._startCloudSyncLoop();
        } else {
          this._saveSessionToken('');
        }
      }
    } catch {
      this.cloudEnabled = false;
    }
    this._emit();
  }

  // V8 Native Cloudflare Signup: ONLY unique username + password (max 2 accounts)
  async registerAccount(usernameRaw, passwordRaw) {
    const username = cleanUsername(usernameRaw);
    const password = String(passwordRaw || '');
    if (!USERNAME_RE.test(username)) {
      return { ok: false, message: 'El usuario debe tener 3 a 16 letras, números, _ o -.' };
    }
    if (password.length < 6 || password.length > 64) {
      return { ok: false, message: 'La contraseña debe tener al menos 6 caracteres.' };
    }
    if (this.getCreatedAccountsCount() >= 2) {
      return { ok: false, message: 'Límite alcanzado: solo puedes crear un máximo de 2 cuentas.' };
    }
    if (!this.cloudEnabled) {
      const cfBase = await this._getCfBase();
      if (!cfBase) return { ok: false, message: 'Sin conexión al servidor de cuentas.' };
      this.cloudEnabled = true;
    }
    const res = await this._cfFetch('/auth/register', 'POST', {
      username,
      password,
      deviceId: this._deviceId
    });
    if (res && res.ok && this._applyAuthPayload(res)) {
      this._recordCreatedAccount(res.uid);
      await this._syncFromCloudflare();
      this._startCloudSyncLoop();
      return { ok: true, message: `¡Bienvenido, ${username}! Cuenta creada.` };
    }
    return { ok: false, message: (res && res.message) || 'No se pudo crear la cuenta.' };
  }

  // V8 Login: supports native Cloudflare username+password AND legacy verified email accounts seamlessly
  async signIn(identifierRaw, passwordRaw) {
    const id = String(identifierRaw || '').trim();
    const pass = String(passwordRaw || '');
    if (!id || !pass) {
      return { ok: false, message: 'Ingresa tu usuario y contraseña.' };
    }
    if (!this.cloudEnabled) {
      const cfBase = await this._getCfBase();
      if (!cfBase) return { ok: false, message: 'Sin conexión al servidor de cuentas.' };
      this.cloudEnabled = true;
    }

    // 1. Try native Cloudflare V8 login first
    const res = await this._cfFetch('/auth/login', 'POST', { username: id, password: pass });
    if (res && res.ok && this._applyAuthPayload(res)) {
      await this._syncFromCloudflare();
      this._startCloudSyncLoop();
      return { ok: true, message: `Sesión iniciada como ${this.user.username}.` };
    }

    // 2. If user typed an email (@), seamlessly check legacy verified Firebase Auth account
    if (id.includes('@')) {
      const fbReady = await this._ensureLazyFirebaseAuth();
      if (fbReady) {
        try {
          const cred = await this._fb.authMod.signInWithEmailAndPassword(this._auth, id, pass);
          try { await cred.user.reload(); } catch { /* ignore */ }
          if (!cred.user.emailVerified) {
            this.pendingVerificationEmail = cred.user.email || id;
            this._emit();
            return { ok: false, needsVerification: true, message: 'Verifica tu correo desde el enlace enviado antes de iniciar sesión.' };
          }
          const idToken = await cred.user.getIdToken(true);
          const sessRes = await this._cfFetch('/auth/session', 'POST', {
            idToken,
            username: cred.user.displayName || ''
          });
          if (sessRes && sessRes.ok && this._applyAuthPayload(sessRes)) {
            this.pendingVerificationEmail = '';
            await this._syncFromCloudflare();
            this._startCloudSyncLoop();
            return { ok: true, message: `Sesión iniciada como ${this.user.username}.` };
          }
        } catch {
          // Fall through to unified invalid credentials message
        }
      }
    }

    return { ok: false, message: (res && res.message) || 'Usuario o contraseña incorrectos.' };
  }

  // Security: add or update recovery email + trigger real verification email
  async setRecoveryEmail(emailRaw) {
    if (!this.user || !this._cfSession) return { ok: false, message: 'Inicia sesión primero.' };
    const email = String(emailRaw || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return { ok: false, message: 'Ingresa un correo electrónico válido.' };
    }
    const res = await this._cfFetch('/auth/security/email', 'POST', { email });
    if (res && res.ok) {
      this.user.recoveryEmail = res.recoveryEmail || email;
      this.user.email = this.user.recoveryEmail;
      this.user.emailVerified = Boolean(res.emailVerified);
      if (res.cfToken) {
        this._cfSession.cfToken = res.cfToken;
        this._cfSession.sandbox = Boolean(res.sandbox);
        this._cfSession.crown = Boolean(res.crown);
        this._saveSessionToken(res.cfToken);
      }
      let emailDelivered = Boolean(res.emailSent);
      if (!this.user.emailVerified && !emailDelivered) {
        // Fallback real email delivery via Firebase Auth pointing to our branded HTML/CSS/JS verification page
        try {
          const fbReady = await this._ensureLazyFirebaseAuth();
          if (fbReady && this._auth && this._fb && this._fb.authMod) {
            const cfBase = await this._getCfBase();
            const actionCfg = cfBase ? { url: `${cfBase}/auth/verify-email?verified=1` } : undefined;
            const curFb = this._auth.currentUser;
            if (curFb && String(curFb.email || '').toLowerCase() === email) {
              if (curFb.emailVerified) {
                const idToken = await curFb.getIdToken(true);
                const confirmRes = await this._cfFetch('/auth/security/email', 'POST', { email, firebaseIdToken: idToken });
                if (confirmRes && confirmRes.ok && confirmRes.emailVerified) {
                  this.user.emailVerified = true;
                  if (confirmRes.cfToken) {
                    this._cfSession.cfToken = confirmRes.cfToken;
                    this._cfSession.sandbox = Boolean(confirmRes.sandbox);
                    this._cfSession.crown = Boolean(confirmRes.crown);
                    this._saveSessionToken(confirmRes.cfToken);
                  }
                  emailDelivered = true;
                }
              } else {
                await this._fb.authMod.sendEmailVerification(curFb, actionCfg);
                emailDelivered = true;
              }
            } else {
              const randBytes = new Uint8Array(18);
              crypto.getRandomValues(randBytes);
              const randPass = 'Vf!' + Array.from(randBytes, (b) => b.toString(16).padStart(2, '0')).join('');
              try {
                const cred = await this._fb.authMod.createUserWithEmailAndPassword(this._auth, email, randPass);
                if (cred && cred.user) {
                  await this._fb.authMod.sendEmailVerification(cred.user, actionCfg);
                  emailDelivered = true;
                }
              } catch (fbErr) {
                const code = fbErr && fbErr.code ? String(fbErr.code) : '';
                if (code === 'auth/email-already-in-use' && this._fb.authMod.sendPasswordResetEmail) {
                  // Send official verification/ownership email even if email already existed in legacy Firebase Auth
                  await this._fb.authMod.sendPasswordResetEmail(this._auth, email, actionCfg).catch(() => {});
                  emailDelivered = true;
                }
              }
            }
          }
        } catch { /* non-fatal */ }
      }
      this._upsertSavedAccount(this.user);
      this._emit();
      if (this.user.emailVerified) {
        return { ok: true, emailVerified: true, message: 'Correo de recuperación verificado y guardado.' };
      }
      return {
        ok: true,
        emailVerified: false,
        pendingVerification: true,
        message: emailDelivered
          ? 'Te enviamos un correo de verificación. Revisa tu bandeja de entrada (o Spam) y luego pulsa "Ya verifiqué mi correo".'
          : 'Correo guardado como pendiente. Abre el enlace de verificación cuando llegue y pulsa "Ya verifiqué mi correo".'
      };
    }
    return { ok: false, message: (res && res.message) || 'No se pudo guardar el correo.' };
  }

  // Security: check whether recovery email verification link was clicked
  async checkRecoveryEmailVerified() {
    if (!this.user || !this._cfSession) return { ok: false, message: 'Inicia sesión primero.' };
    // 1. Check Cloudflare directly (works when verified via /auth/verify-email?token=...)
    const me = await this._cfFetch('/auth/me', 'GET');
    if (me && me.ok && me.emailVerified) {
      this.user.recoveryEmail = me.recoveryEmail || this.user.recoveryEmail;
      this.user.emailVerified = true;
      if (me.cfToken) {
        this._cfSession.cfToken = me.cfToken;
        this._cfSession.sandbox = Boolean(me.sandbox);
        this._cfSession.crown = Boolean(me.crown);
        this._saveSessionToken(me.cfToken);
      }
      this._upsertSavedAccount(this.user);
      this._emit();
      return { ok: true, verified: true, message: '¡Correo de recuperación verificado correctamente!' };
    }
    // 2. Check Firebase Auth verification fallback and sync cryptographically to Cloudflare
    try {
      const fbReady = await this._ensureLazyFirebaseAuth();
      if (fbReady && this._auth && this._auth.currentUser) {
        await this._auth.currentUser.reload();
        if (this._auth.currentUser.emailVerified) {
          const idToken = await this._auth.currentUser.getIdToken(true);
          const confirmRes = await this._cfFetch('/auth/security/email', 'POST', {
            email: this._auth.currentUser.email || this.user.recoveryEmail || '',
            firebaseIdToken: idToken
          });
          if (confirmRes && confirmRes.ok && confirmRes.emailVerified) {
            this.user.recoveryEmail = confirmRes.recoveryEmail || this.user.recoveryEmail;
            this.user.emailVerified = true;
            if (confirmRes.cfToken) {
              this._cfSession.cfToken = confirmRes.cfToken;
              this._cfSession.sandbox = Boolean(confirmRes.sandbox);
              this._cfSession.crown = Boolean(confirmRes.crown);
              this._saveSessionToken(confirmRes.cfToken);
            }
            this._upsertSavedAccount(this.user);
            this._emit();
            return { ok: true, verified: true, message: '¡Correo de recuperación verificado correctamente!' };
          }
        }
      }
    } catch { /* non-fatal */ }
    return {
      ok: false,
      verified: false,
      message: 'Aún no detectamos la verificación. Abre el enlace enviado a tu correo y vuelve a intentar.'
    };
  }

  // Security: change password while logged in
  async changePassword(currentPassword, newPassword) {
    if (!this.user || !this._cfSession) return { ok: false, message: 'Inicia sesión primero.' };
    const res = await this._cfFetch('/auth/security/password', 'POST', {
      currentPassword: String(currentPassword || ''),
      newPassword: String(newPassword || '')
    });
    if (res && res.ok) {
      return { ok: true, message: res.message || 'Contraseña actualizada.' };
    }
    return { ok: false, message: (res && res.message) || 'No se pudo cambiar la contraseña.' };
  }

  // Security: generate 6 single-use recovery codes
  async generateRecoveryCodes() {
    if (!this.user || !this._cfSession) return { ok: false, message: 'Inicia sesión primero.' };
    const res = await this._cfFetch('/auth/security/recovery-codes', 'POST', {});
    if (res && res.ok && Array.isArray(res.codes)) {
      this.user.recoveryCodesLeft = res.codes.length;
      this._emit();
      return { ok: true, codes: res.codes, message: res.message || 'Códigos de recuperación generados.' };
    }
    return { ok: false, message: (res && res.message) || 'No se pudieron generar los códigos.' };
  }

  // Public Password Reset using Username + Recovery Code
  async recoverPasswordWithCode(username, recoveryCode, newPassword) {
    if (!this.cloudEnabled) {
      const cfBase = await this._getCfBase();
      if (!cfBase) return { ok: false, message: 'Sin conexión al servidor.' };
      this.cloudEnabled = true;
    }
    const res = await this._cfFetch('/auth/recover', 'POST', {
      username: String(username || '').trim(),
      recoveryCode: String(recoveryCode || '').trim(),
      newPassword: String(newPassword || '')
    });
    if (res && res.ok) {
      return { ok: true, message: res.message || 'Contraseña restablecida. Inicia sesión ahora.' };
    }
    return { ok: false, message: (res && res.message) || 'No se pudo restablecer la contraseña.' };
  }

  async updateUsername(usernameRaw) {
    const username = cleanUsername(usernameRaw);
    if (!USERNAME_RE.test(username)) {
      return { ok: false, message: 'El usuario debe tener 3 a 16 caracteres (letras, números, _ o -).' };
    }
    if (!this.user || !this._cfSession) {
      return { ok: false, message: 'Primero inicia sesión.' };
    }
    const res = await this._cfFetch('/social/username', 'POST', { username });
    if (res && res.ok) {
      this.user.username = res.username || username;
      this._upsertSavedAccount(this.user);
      this._emit();
      return { ok: true, message: res.message || `Usuario actualizado: ${username}` };
    }
    return { ok: false, message: (res && res.message) || 'Ese nombre ya está en uso.' };
  }

  switchAccount(uid) {
    const acc = this.savedAccounts.find((a) => a.uid === uid);
    if (!acc) return { ok: false, message: 'Cuenta no encontrada.' };
    return { ok: true, username: acc.username, email: acc.email || '', message: `Ingresa la contraseña de ${acc.username}.` };
  }

  async signOut() {
    this._stopCloudSyncLoop();
    if (this.cloudEnabled && this._cfSession && this._cfSession.cfToken) {
      await this.setPresence('offline', null);
    }
    this._cfSession = null;
    this._saveSessionToken('');
    this.user = null;
    this.friends = [];
    this.incomingRequests = [];
    this.outgoingRequests = [];
    this.roomInvites = [];
    this.pendingVerificationEmail = '';
    if (this._auth && this._fb && this._fb.authMod) {
      await this._fb.authMod.signOut(this._auth).catch(() => {});
    }
    this._emit();
  }

  async sendFriendRequest(queryRaw) {
    const q = String(queryRaw || '').trim();
    if (!q) return { ok: false, message: 'Escribe un ID VF-XXXXXX o un usuario.' };
    if (!this.user || !this._cfSession) return { ok: false, message: 'Inicia sesión primero.' };
    const res = await this._cfFetch('/social/friend-request', 'POST', { query: q });
    if (res && res.ok) {
      await this._syncFromCloudflare();
      return { ok: true, message: res.message || 'Solicitud enviada.' };
    }
    return { ok: false, message: (res && res.message) || 'No se pudo enviar la solicitud.' };
  }

  async respondFriendRequest(reqId, accept) {
    if (!this.user || !this._cfSession) return { ok: false, message: 'Inicia sesión primero.' };
    const res = await this._cfFetch('/social/friend-respond', 'POST', { reqId, accept: Boolean(accept) });
    if (res && res.ok) {
      await this._syncFromCloudflare();
      return { ok: true, message: res.message || (accept ? 'Amigo agregado.' : 'Solicitud rechazada.') };
    }
    return { ok: false, message: (res && res.message) || 'No se pudo procesar la solicitud.' };
  }

  async sendRoomInvite(friendUid, roomInfo = {}) {
    if (!this.user || !this._cfSession) return { ok: false, message: 'Inicia sesión primero.' };
    const roomCode = (roomInfo.roomCode || this.activeRoom || makeRoomCode()).toUpperCase().slice(0, 16);
    this.activeRoom = roomCode;
    const payload = {
      roomCode,
      mapId: String(roomInfo.mapId || 'de_polvo').slice(0, 24),
      mapTitle: String(roomInfo.mapTitle || 'Polvo').slice(0, 24),
      mode: roomInfo.mode === 'ffa' ? 'ffa' : 'tdm'
    };
    const res = await this._cfFetch('/social/room-invite', 'POST', { friendUid, roomInfo: payload });
    if (res && res.ok) {
      return { ok: true, roomCode: res.roomCode || roomCode, message: res.message || `Invitación enviada (sala ${roomCode}).` };
    }
    return { ok: false, message: (res && res.message) || 'No se pudo enviar la invitación.' };
  }

  async respondRoomInvite(inviteId, accept) {
    const inv = this.roomInvites.find((i) => i.id === inviteId);
    if (!this.user || !this._cfSession) return { ok: false, message: 'Inicia sesión primero.' };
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
    if (!this.user || !this._cfSession) return;
    this.user.status = safeStatus;
    this.user.currentMatch = cleanMatch;
    await this._cfFetch('/social/presence', 'POST', { status: safeStatus, currentMatch: cleanMatch }).catch(() => {});
  }
}
