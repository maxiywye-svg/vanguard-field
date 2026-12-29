/**
 * Motor de Disparo Procedural de 100 Capas (Web Audio API)
 * Zero-dependency · Sin interfaz · Listo para integrar en juegos o apps web.
 *
 * Uso rapido:
 *   const gun = window.Gunshot100Layers;
 *   gun.init();            // Llamar dentro de un toque/clic del usuario
 *   gun.fireShot();        // Disparo unico (polifonico, no corta ecos previos)
 *   gun.startTrigger();    // Mantiene rafaga continua
 *   gun.releaseTrigger();  // Detiene rafaga y diluye la cola suavemente
 */
(function (global) {
  "use strict";

  const Gunshot100Layers = {
    ctx: null,
    compressor: null,
    masterGain: null,
    tailBus: null,
    tailLp: null,
    tailOut: null,
    shotBuffers: [],
    unlocked: false,
    volume: 0.85,
    rpm: 600,
    tailSec: 1.35,
    variationAmt: 0.08,
    activeVoices: 0,
    isHeld: false,
    fireInterval: null,
    lastVariant: -1,

    init: function (existingCtx) {
      if (!this.ctx) {
        if (existingCtx) {
          this.ctx = existingCtx;
        } else {
          const Ctx = global.AudioContext || global.webkitAudioContext;
          if (!Ctx) return null;
          this.ctx = new Ctx();
        }

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -10;
        this.compressor.knee.value = 12;
        this.compressor.ratio.value = 8;
        this.compressor.attack.value = 0.002;
        this.compressor.release.value = 0.14;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume;

        // Red de eco/cola ligera de 4 taps con feedback
        this.tailBus = this.ctx.createGain();
        this.tailBus.gain.value = 0.55;

        this.tailLp = this.ctx.createBiquadFilter();
        this.tailLp.type = "lowpass";
        this.tailLp.frequency.value = 2100;

        this.tailOut = this.ctx.createGain();
        this.tailOut.gain.value = 0.55;

        const tapTimes = [0.043, 0.097, 0.167, 0.271];
        const tapGains = [0.42, 0.34, 0.26, 0.18];
        for (let i = 0; i < tapTimes.length; i++) {
          const d = this.ctx.createDelay(0.5);
          d.delayTime.value = tapTimes[i];
          const fb = this.ctx.createGain();
          fb.gain.value = 0.36;
          const g = this.ctx.createGain();
          g.gain.value = tapGains[i];

          this.tailBus.connect(d);
          d.connect(fb);
          fb.connect(d);
          d.connect(g);
          g.connect(this.tailLp);
        }

        this.tailLp.connect(this.tailOut);
        this.tailOut.connect(this.compressor);
        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.bakeAllVariations(this.ctx);
      }

      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(function () {});
      }

      if (!this.unlocked && this.ctx) {
        const sBuf = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
        const sSrc = this.ctx.createBufferSource();
        sSrc.buffer = sBuf;
        sSrc.connect(this.ctx.destination);
        sSrc.start(0);
        this.unlocked = true;
      }

      return this.ctx;
    },

    bakeAllVariations: function (ctx) {
      this.shotBuffers = [];
      const count = 6;
      for (let v = 0; v < count; v++) {
        this.shotBuffers.push(this.bake100LayerShot(ctx, 1 + (v - 2.5) * 0.025));
      }
    },

    bake100LayerShot: function (ctx, pitchBias) {
      const sr = ctx.sampleRate;
      const durSec = 0.92;
      const len = Math.floor(sr * durSec);
      const buf = ctx.createBuffer(1, len, sr);
      const out = buf.getChannelData(0);

      const white = new Float32Array(len);
      const pink = new Float32Array(len);
      const violet = new Float32Array(len);
      let b0 = 0, b1 = 0, b2 = 0, prevW = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        white[i] = w;
        b0 = 0.997 * b0 + w * 0.06;
        b1 = 0.985 * b1 + w * 0.08;
        b2 = 0.950 * b2 + w * 0.14;
        pink[i] = (b0 + b1 + b2 + w * 0.28) * 0.52;
        violet[i] = (w - prevW) * 0.5;
        prevW = w;
      }

      // 1-12: Sub-Punch drops
      for (let L = 0; L < 12; L++) {
        const start = Math.floor((0.0008 * L) * sr);
        const lDur = Math.floor((0.085 + L * 0.011) * sr);
        const f0 = (230 - L * 9) * pitchBias * (0.94 + Math.random() * 0.12);
        const f1 = (32 + (L % 5) * 4) * pitchBias;
        const amp = 0.16 / (1 + L * 0.12);
        let phase = 0;
        const end = Math.min(len, start + lDur);
        for (let i = start; i < end; i++) {
          const p = (i - start) / lDur;
          const freq = f1 + (f0 - f1) * Math.exp(-p * 9.5);
          phase += (2 * Math.PI * freq) / sr;
          const env = Math.exp(-p * 5.2);
          const s = (L % 3 === 0) ? (2 / Math.PI) * Math.asin(Math.sin(phase)) : Math.sin(phase);
          out[i] += s * env * amp;
        }
      }

      // 13-36: Cuerpo de polvora (24 capas ruido rosa/blanco)
      for (let L = 0; L < 24; L++) {
        const start = Math.floor((0.0011 * L + Math.random() * 0.0018) * sr);
        const lDur = Math.floor((0.10 + L * 0.010) * sr);
        const src = (L % 2 === 0) ? pink : white;
        const alphaBase = 0.08 + (L % 8) * 0.075;
        const amp = 0.088;
        let lp = 0;
        const end = Math.min(len, start + lDur);
        for (let i = start; i < end; i++) {
          const p = (i - start) / lDur;
          const alpha = Math.max(0.02, alphaBase * Math.exp(-p * 3.1));
          lp += alpha * (src[i] - lp);
          const env = Math.exp(-p * (4.0 + (L % 4) * 0.8));
          out[i] += lp * env * amp;
        }
      }

      // 37-54: Crack supersonico (18 capas HP)
      for (let L = 0; L < 18; L++) {
        const start = Math.floor((0.0005 * L + Math.random() * 0.0015) * sr);
        const lDur = Math.floor((0.008 + Math.random() * 0.016) * sr);
        const src = (L % 3 === 0) ? violet : white;
        const amp = 0.095;
        let prev = 0;
        const end = Math.min(len, start + lDur);
        for (let i = start; i < end; i++) {
          const p = (i - start) / lDur;
          const hp = src[i] - prev * 0.72;
          prev = src[i];
          out[i] += hp * Math.exp(-p * 7.5) * amp;
        }
      }

      // 55-68: Ataques FM metalicos (14 capas)
      for (let L = 0; L < 14; L++) {
        const start = Math.floor((0.0009 * L) * sr);
        const lDur = Math.floor((0.07 + L * 0.006) * sr);
        const fc = (155 + L * 18) * pitchBias;
        const fm = (640 + L * 115) * pitchBias;
        const idx0 = 5.5 + (L % 4) * 1.4;
        const amp = 0.062;
        const end = Math.min(len, start + lDur);
        for (let i = start; i < end; i++) {
          const t = (i - start) / sr;
          const p = (i - start) / lDur;
          const idx = idx0 * Math.exp(-p * 11.0);
          out[i] += Math.sin(2 * Math.PI * fc * t + idx * Math.sin(2 * Math.PI * fm * t)) * Math.exp(-p * 6.5) * amp;
        }
      }

      // 69-80: Cerrojo, resorte y casquillo (12 capas)
      for (let L = 0; L < 12; L++) {
        const start = Math.floor((0.013 + L * 0.0065 + Math.random() * 0.002) * sr);
        const lDur = Math.floor((L < 9 ? 0.016 : 0.055) * sr);
        const freq = (2300 + L * 360) * pitchBias;
        const amp = L < 9 ? 0.058 : 0.032;
        const end = Math.min(len, start + lDur);
        for (let i = start; i < end; i++) {
          const t = (i - start) / sr;
          const p = (i - start) / lDur;
          out[i] += Math.sin(2 * Math.PI * freq * t) * Math.exp(-p * (L < 9 ? 9.0 : 5.5)) * amp;
        }
      }

      // 81-90: Reflexiones tempranas urbanas (10 capas)
      for (let L = 0; L < 10; L++) {
        const start = Math.floor((0.018 + L * 0.011 + Math.random() * 0.003) * sr);
        const lDur = Math.floor((0.09 + L * 0.014) * sr);
        let lp = 0;
        const alpha = 0.06 + (L % 4) * 0.04;
        const amp = 0.065 / (1 + L * 0.14);
        const end = Math.min(len, start + lDur);
        for (let i = start; i < end; i++) {
          const p = (i - start) / lDur;
          lp += alpha * (pink[i] - lp);
          out[i] += lp * Math.exp(-p * 4.2) * amp;
        }
      }

      // 91-100: Cola difusa (10 capas)
      for (let L = 0; L < 10; L++) {
        const start = Math.floor((0.045 + L * 0.038) * sr);
        const lDur = Math.floor((0.28 + L * 0.035) * sr);
        let lp = 0;
        const alpha = Math.max(0.015, 0.09 - L * 0.006);
        const amp = 0.052 / (1 + L * 0.16);
        const end = Math.min(len, start + lDur);
        for (let i = start; i < end; i++) {
          const p = (i - start) / lDur;
          lp += alpha * (pink[i] - lp);
          out[i] += lp * Math.exp(-p * 3.1) * amp;
        }
      }

      let peak = 0;
      for (let i = 0; i < len; i++) {
        const x = Math.tanh(out[i] * 1.45);
        out[i] = x;
        const a = Math.abs(x);
        if (a > peak) peak = a;
      }
      if (peak > 0.001) {
        const norm = 0.92 / peak;
        for (let i = 0; i < len; i++) out[i] *= norm;
      }
      return buf;
    },

    setVolume: function (v) {
      this.volume = Math.max(0, Math.min(1, v));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.015);
      }
    },

    setRPM: function (rpm) {
      this.rpm = Math.max(120, Math.min(1400, rpm));
    },

    setTail: function (seconds) {
      this.tailSec = Math.max(0.3, Math.min(3.0, seconds));
    },

    setVariation: function (amount) {
      this.variationAmt = Math.max(0, Math.min(0.2, amount));
    },

    fireShot: function () {
      const ctx = this.init();
      if (!ctx || this.shotBuffers.length === 0) return;

      const now = ctx.currentTime;
      const tail = this.tailSec;

      let idx = Math.floor(Math.random() * this.shotBuffers.length);
      if (idx === this.lastVariant && this.shotBuffers.length > 1) {
        idx = (idx + 1) % this.shotBuffers.length;
      }
      this.lastVariant = idx;

      this.tailOut.gain.cancelScheduledValues(now);
      this.tailOut.gain.setTargetAtTime(0.58, now, 0.015);
      this.tailLp.frequency.cancelScheduledValues(now);
      this.tailLp.frequency.setTargetAtTime(2200, now, 0.02);

      const jitter = 1 + (Math.random() * 2 - 1) * this.variationAmt;
      const voiceScale = 0.90 / Math.pow(Math.max(1, this.activeVoices + 1), 0.18);

      const src = ctx.createBufferSource();
      src.buffer = this.shotBuffers[idx];
      src.playbackRate.value = jitter;

      const flt = ctx.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(5200 * jitter, now);
      flt.frequency.exponentialRampToValueAtTime(1400 * jitter, now + 0.35);

      const vGain = ctx.createGain();
      vGain.gain.setValueAtTime(voiceScale, now);

      const sub = ctx.createOscillator();
      sub.type = "sine";
      sub.frequency.setValueAtTime(165 * jitter, now);
      sub.frequency.exponentialRampToValueAtTime(38 * jitter, now + 0.045);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(voiceScale * 0.42, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      src.connect(flt);
      flt.connect(vGain);
      vGain.connect(this.compressor);
      vGain.connect(this.tailBus);

      sub.connect(subGain);
      subGain.connect(this.compressor);

      src.start(now);
      sub.start(now);
      sub.stop(now + 0.12);

      this.activeVoices++;
      const self = this;
      const cleanupMs = Math.ceil((Math.max(0.95, tail) + 0.45) * 1000);
      global.setTimeout(function () {
        try { src.disconnect(); } catch (e) {}
        try { flt.disconnect(); } catch (e) {}
        try { vGain.disconnect(); } catch (e) {}
        try { sub.disconnect(); } catch (e) {}
        try { subGain.disconnect(); } catch (e) {}
        self.activeVoices = Math.max(0, self.activeVoices - 1);
      }, cleanupMs);
    },

    startTrigger: function () {
      if (this.isHeld) return;
      this.isHeld = true;
      this.fireShot();
      const intervalMs = Math.max(50, Math.round(60000 / this.rpm));
      const self = this;
      this.fireInterval = global.setInterval(function () {
        if (self.isHeld) self.fireShot();
      }, intervalMs);
    },

    releaseTrigger: function () {
      if (!this.isHeld) return;
      this.isHeld = false;
      global.clearInterval(this.fireInterval);
      this.fireInterval = null;

      if (this.ctx && this.tailOut && this.tailLp) {
        const now = this.ctx.currentTime;
        const fade = Math.max(0.45, this.tailSec);
        this.tailLp.frequency.cancelScheduledValues(now);
        this.tailLp.frequency.setValueAtTime(Math.max(280, this.tailLp.frequency.value), now);
        this.tailLp.frequency.exponentialRampToValueAtTime(240, now + fade);

        this.tailOut.gain.cancelScheduledValues(now);
        this.tailOut.gain.setValueAtTime(Math.max(0.05, this.tailOut.gain.value), now);
        this.tailOut.gain.setTargetAtTime(0.02, now, fade * 0.45);
      }
    }
  };

  global.Gunshot100Layers = Gunshot100Layers;
})(typeof window !== "undefined" ? window : globalThis);
