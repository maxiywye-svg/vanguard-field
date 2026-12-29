/**
 * Subfusil Tactico (SMG) - 100 Capas (window.Smg100Layers)
 * Zero-dependency · Sin interfaz · Web Audio API nativo
 */
(function (global) {
  "use strict";

  const SmgEngine = {
        ctx: null,
        compressor: null,
        masterGain: null,
        analyser: null,
        tailBus: null,
        tailLp: null,
        tailOut: null,
        shotBuffers: [],
        unlocked: false,
        volume: 0.85,
        rpm: 860,
        tailSec: 0.95,
        variationAmt: 0.07,
        fireMode: "auto", // auto | burst | semi
        scopeMode: "wave",
        activeVoices: 0,
        totalShots: 0,
        peakHold: 0,
        peakHoldTime: 0,
        isHeld: false,
        fireInterval: null,
        burstTimers: [],
        tailTimer: null,
        lastVariant: -1,

        showDiag: function (msg) {
          // standalone: no DOM diag
        },

        init: function (existingCtx) {
          try {
            if (!this.ctx) {
              const Ctx = window.AudioContext || window.webkitAudioContext;
              if (!existingCtx && !Ctx) {
                this.showDiag("Este navegador no soporta Web Audio API.");
                return null;
              }
              this.ctx = existingCtx || new Ctx();

              this.compressor = this.ctx.createDynamicsCompressor();
              this.compressor.threshold.value = -10;
              this.compressor.knee.value = 10;
              this.compressor.ratio.value = 9;
              this.compressor.attack.value = 0.0015;
              this.compressor.release.value = 0.11;

              this.masterGain = this.ctx.createGain();
              this.masterGain.gain.value = this.volume;

              this.analyser = this.ctx.createAnalyser();
              this.analyser.fftSize = 1024;
              this.analyser.smoothingTimeConstant = 0.7;

              // Red de eco urbano compacto de 4 taps (mas corta y viva que rifle)
              this.tailBus = this.ctx.createGain();
              this.tailBus.gain.value = 0.48;

              this.tailLp = this.ctx.createBiquadFilter();
              this.tailLp.type = "lowpass";
              this.tailLp.frequency.value = 2400;

              this.tailOut = this.ctx.createGain();
              this.tailOut.gain.value = 0.46;

              const tapTimes = [0.029, 0.067, 0.123, 0.197];
              const tapGains = [0.40, 0.30, 0.22, 0.15];
              for (let i = 0; i < tapTimes.length; i++) {
                const d = this.ctx.createDelay(0.4);
                d.delayTime.value = tapTimes[i];
                const fb = this.ctx.createGain();
                fb.gain.value = 0.32;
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
              this.masterGain.connect(this.analyser);
              this.analyser.connect(this.ctx.destination);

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

            this.showDiag("");
            return this.ctx;
          } catch (err) {
            this.showDiag("Error de audio: " + (err && err.message ? err.message : String(err)));
            return null;
          }
        },

        bakeAllVariations: function (ctx) {
          this.shotBuffers = [];
          for (let v = 0; v < 6; v++) {
            this.shotBuffers.push(this.bakeSmg100Layers(ctx, 1 + (v - 2.5) * 0.028));
          }
        },

        bakeSmg100Layers: function (ctx, pitchBias) {
          const sr = ctx.sampleRate;
          const durSec = 0.56; // Mas corto y tenso que rifle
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
            b0 = 0.996 * b0 + w * 0.07;
            b1 = 0.980 * b1 + w * 0.09;
            b2 = 0.940 * b2 + w * 0.15;
            pink[i] = (b0 + b1 + b2 + w * 0.30) * 0.52;
            violet[i] = (w - prevW) * 0.5;
            prevW = w;
          }

          // GRUPO 1 (12 capas): Punch compacto 9mm (280-165 -> 58-92 Hz)
          for (let L = 0; L < 12; L++) {
            const start = Math.floor((0.0005 * L) * sr);
            const lDur = Math.floor((0.048 + L * 0.006) * sr);
            const f0 = (290 - L * 10) * pitchBias * (0.94 + Math.random() * 0.12);
            const f1 = (60 + (L % 5) * 7) * pitchBias;
            const amp = 0.165 / (1 + L * 0.12);
            let phase = 0;
            const end = Math.min(len, start + lDur);
            for (let i = start; i < end; i++) {
              const p = (i - start) / lDur;
              const freq = f1 + (f0 - f1) * Math.exp(-p * 12.5);
              phase += (2 * Math.PI * freq) / sr;
              const env = Math.exp(-p * 6.8);
              const s = (L % 2 === 0) ? Math.sin(phase) : (2 / Math.PI) * Math.asin(Math.sin(phase));
              out[i] += s * env * amp;
            }
          }

          // GRUPO 2 (24 capas): Gas y polvora corta (enfocado en 240-1800 Hz)
          for (let L = 0; L < 24; L++) {
            const start = Math.floor((0.0007 * L + Math.random() * 0.0012) * sr);
            const lDur = Math.floor((0.055 + L * 0.0055) * sr);
            const src = (L % 2 === 0) ? white : pink;
            const alphaBase = 0.16 + (L % 8) * 0.085;
            const amp = 0.092;
            let lp = 0;
            const end = Math.min(len, start + lDur);
            for (let i = start; i < end; i++) {
              const p = (i - start) / lDur;
              const alpha = Math.max(0.035, alphaBase * Math.exp(-p * 4.2));
              lp += alpha * (src[i] - lp);
              out[i] += lp * Math.exp(-p * 5.8) * amp;
            }
          }

          // GRUPO 3 (18 capas): Crack agudo HP ultra corto
          for (let L = 0; L < 18; L++) {
            const start = Math.floor((0.0004 * L + Math.random() * 0.001) * sr);
            const lDur = Math.floor((0.005 + Math.random() * 0.012) * sr);
            const src = (L % 2 === 0) ? violet : white;
            const amp = 0.105;
            let prev = 0;
            const end = Math.min(len, start + lDur);
            for (let i = start; i < end; i++) {
              const p = (i - start) / lDur;
              const hp = src[i] - prev * 0.78;
              prev = src[i];
              out[i] += hp * Math.exp(-p * 8.5) * amp;
            }
          }

          // GRUPO 4 (14 capas): Ataques FM secos de recamara metalica
          for (let L = 0; L < 14; L++) {
            const start = Math.floor((0.0006 * L) * sr);
            const lDur = Math.floor((0.042 + L * 0.0038) * sr);
            const fc = (240 + L * 24) * pitchBias;
            const fm = (920 + L * 145) * pitchBias;
            const idx0 = 4.8 + (L % 4) * 1.2;
            const amp = 0.068;
            const end = Math.min(len, start + lDur);
            for (let i = start; i < end; i++) {
              const t = (i - start) / sr;
              const p = (i - start) / lDur;
              const idx = idx0 * Math.exp(-p * 14.0);
              out[i] += Math.sin(2 * Math.PI * fc * t + idx * Math.sin(2 * Math.PI * fm * t)) * Math.exp(-p * 8.2) * amp;
            }
          }

          // GRUPO 5 (14 capas): Cerrojo ciclico rapido, muelle y casquillo
          for (let L = 0; L < 14; L++) {
            const start = Math.floor((0.009 + L * 0.0042 + Math.random() * 0.0015) * sr);
            const lDur = Math.floor((L < 10 ? 0.011 : 0.036) * sr);
            const freq = (2800 + L * 330) * pitchBias;
            const amp = L < 10 ? 0.068 : 0.036;
            const end = Math.min(len, start + lDur);
            for (let i = start; i < end; i++) {
              const t = (i - start) / sr;
              const p = (i - start) / lDur;
              out[i] += Math.sin(2 * Math.PI * freq * t) * Math.exp(-p * (L < 10 ? 10.5 : 6.2)) * amp;
            }
          }

          // GRUPO 6 (10 capas): Reflexiones cortas urbanas
          for (let L = 0; L < 10; L++) {
            const start = Math.floor((0.012 + L * 0.0075 + Math.random() * 0.002) * sr);
            const lDur = Math.floor((0.055 + L * 0.009) * sr);
            let lp = 0;
            const alpha = 0.09 + (L % 4) * 0.045;
            const amp = 0.062 / (1 + L * 0.14);
            const end = Math.min(len, start + lDur);
            for (let i = start; i < end; i++) {
              const p = (i - start) / lDur;
              lp += alpha * (pink[i] - lp);
              out[i] += lp * Math.exp(-p * 5.2) * amp;
            }
          }

          // GRUPO 7 (8 capas): Cola difusa compacta
          for (let L = 0; L < 8; L++) {
            const start = Math.floor((0.030 + L * 0.025) * sr);
            const lDur = Math.floor((0.18 + L * 0.025) * sr);
            let lp = 0;
            const alpha = Math.max(0.022, 0.10 - L * 0.008);
            const amp = 0.048 / (1 + L * 0.18);
            const end = Math.min(len, start + lDur);
            for (let i = start; i < end; i++) {
              const p = (i - start) / lDur;
              lp += alpha * (pink[i] - lp);
              out[i] += lp * Math.exp(-p * 3.8) * amp;
            }
          }

          // Saturacion suave + normalizacion limpia
          let peak = 0;
          for (let i = 0; i < len; i++) {
            const x = Math.tanh(out[i] * 1.55);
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

          // Reactiva la cola suavemente sin cortar tiros anteriores
          this.tailOut.gain.cancelScheduledValues(now);
          this.tailOut.gain.setTargetAtTime(0.48, now, 0.012);
          this.tailLp.frequency.cancelScheduledValues(now);
          this.tailLp.frequency.setTargetAtTime(2500, now, 0.015);

          const jitter = 1 + (Math.random() * 2 - 1) * this.variationAmt;
          const voiceScale = 0.88 / Math.pow(Math.max(1, this.activeVoices + 1), 0.2);

          // 100 capas horneadas de subfusil
          const src = ctx.createBufferSource();
          src.buffer = this.shotBuffers[idx];
          src.playbackRate.value = jitter;

          // Peaking medio-agresivo para que muerda bien en parlante de celular
          const bark = ctx.createBiquadFilter();
          bark.type = "peaking";
          bark.frequency.value = 520 * jitter;
          bark.Q.value = 1.2;
          bark.gain.value = 4.5;

          const lp = ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.setValueAtTime(6200 * jitter, now);
          lp.frequency.exponentialRampToValueAtTime(1800 * jitter, now + 0.18);

          const vGain = ctx.createGain();
          vGain.gain.setValueAtTime(voiceScale, now);

          // Punch vivo rapido de boca de canon 9mm
          const pop = ctx.createOscillator();
          pop.type = "triangle";
          pop.frequency.setValueAtTime(240 * jitter, now);
          pop.frequency.exponentialRampToValueAtTime(68 * jitter, now + 0.032);

          const popGain = ctx.createGain();
          popGain.gain.setValueAtTime(voiceScale * 0.36, now);
          popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

          src.connect(bark);
          bark.connect(lp);
          lp.connect(vGain);
          vGain.connect(this.compressor);
          vGain.connect(this.tailBus);

          pop.connect(popGain);
          popGain.connect(this.compressor);

          src.start(now);
          pop.start(now);
          pop.stop(now + 0.075);

          this.activeVoices++;
          this.totalShots++;
          

          const self = this;
          const cleanupMs = Math.ceil((Math.max(0.6, tail) + 0.4) * 1000);
          window.setTimeout(function () {
            try { src.disconnect(); } catch (e) {}
            try { bark.disconnect(); } catch (e) {}
            try { lp.disconnect(); } catch (e) {}
            try { vGain.disconnect(); } catch (e) {}
            try { pop.disconnect(); } catch (e) {}
            try { popGain.disconnect(); } catch (e) {}
            self.activeVoices = Math.max(0, self.activeVoices - 1);
            
          }, cleanupMs);
        },

        triggerDown: function () {
          if (this.isHeld) return;
          this.isHeld = true;
          window.clearTimeout(this.tailTimer);
          const intervalMs = Math.max(48, Math.round(60000 / this.rpm));
          const self = this;

          if (this.fireMode === "semi") {
            this.fireShot();
          } else if (this.fireMode === "burst") {
            for (let i = 0; i < 3; i++) {
              const t = window.setTimeout(function () {
                self.fireShot();
                if (i === 2) self.fadeTail();
              }, i * intervalMs);
              this.burstTimers.push(t);
            }
          } else {
            this.fireShot();
            this.fireInterval = window.setInterval(function () {
              if (self.isHeld) self.fireShot();
            }, intervalMs);
          }
          
        },

        triggerUp: function () {
          if (!this.isHeld) return;
          this.isHeld = false;
          window.clearInterval(this.fireInterval);
          this.fireInterval = null;
          if (this.fireMode !== "burst") {
            this.fadeTail();
          }
          
        },

        fadeTail: function () {
          if (!this.ctx || !this.tailOut || !this.tailLp) return;
          const now = this.ctx.currentTime;
          const fade = Math.max(0.35, this.tailSec);

          this.tailLp.frequency.cancelScheduledValues(now);
          this.tailLp.frequency.setValueAtTime(Math.max(300, this.tailLp.frequency.value), now);
          this.tailLp.frequency.exponentialRampToValueAtTime(260, now + fade);

          this.tailOut.gain.cancelScheduledValues(now);
          this.tailOut.gain.setValueAtTime(Math.max(0.04, this.tailOut.gain.value), now);
          this.tailOut.gain.setTargetAtTime(0.02, now, fade * 0.44);

          
        }
      };

  global.Smg100Layers = SmgEngine;
})(typeof window !== "undefined" ? window : globalThis);
