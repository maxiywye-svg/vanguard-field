/**
 * Escopeta Tactica 12G - 100 Capas + Bomba (window.Shotgun100Layers)
 * Zero-dependency · Sin interfaz · Web Audio API nativo
 */
(function (global) {
  "use strict";

  const ShotgunEngine = {
        ctx: null,
        compressor: null,
        masterGain: null,
        analyser: null,
        tailBus: null,
        tailLp: null,
        tailOut: null,
        shotBuffers: [],
        unlocked: false,
        volume: 0.88,
        rpm: 80,
        tailSec: 1.75,
        variationAmt: 0.07,
        autoPump: true,
        scopeMode: "wave",
        activeVoices: 0,
        totalShots: 0,
        peakHold: 0,
        peakHoldTime: 0,
        isHeld: false,
        fireInterval: null,
        pumpTimer: null,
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
              this.compressor.threshold.value = -11;
              this.compressor.knee.value = 14;
              this.compressor.ratio.value = 9;
              this.compressor.attack.value = 0.002;
              this.compressor.release.value = 0.16;

              this.masterGain = this.ctx.createGain();
              this.masterGain.gain.value = this.volume;

              this.analyser = this.ctx.createAnalyser();
              this.analyser.fftSize = 1024;
              this.analyser.smoothingTimeConstant = 0.74;

              // Red de eco profundo de 4 taps (sensacion de cañon/exterior abierto)
              this.tailBus = this.ctx.createGain();
              this.tailBus.gain.value = 0.62;

              this.tailLp = this.ctx.createBiquadFilter();
              this.tailLp.type = "lowpass";
              this.tailLp.frequency.value = 1850;

              this.tailOut = this.ctx.createGain();
              this.tailOut.gain.value = 0.62;

              const tapTimes = [0.061, 0.137, 0.239, 0.373];
              const tapGains = [0.46, 0.36, 0.28, 0.20];
              for (let i = 0; i < tapTimes.length; i++) {
                const d = this.ctx.createDelay(0.6);
                d.delayTime.value = tapTimes[i];
                const fb = this.ctx.createGain();
                fb.gain.value = 0.42;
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
            this.shotBuffers.push(this.bakeShotgun100Layers(ctx, 1 + (v - 2.5) * 0.025));
          }
        },

        bakeShotgun100Layers: function (ctx, pitchBias) {
          const sr = ctx.sampleRate;
          const durSec = 1.25;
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
            b0 = 0.998 * b0 + w * 0.055;
            b1 = 0.989 * b1 + w * 0.08;
            b2 = 0.960 * b2 + w * 0.13;
            pink[i] = (b0 + b1 + b2 + w * 0.24) * 0.56;
            violet[i] = (w - prevW) * 0.5;
            prevW = w;
          }

          // GRUPO 1 (16 capas): Sub-bass boom de impacto en el pecho
          for (let L = 0; L < 16; L++) {
            const start = Math.floor((0.0009 * L) * sr);
            const lDur = Math.floor((0.14 + L * 0.015) * sr);
            const f0 = (160 - L * 4.5) * pitchBias * (0.94 + Math.random() * 0.12);
            const f1 = (24 + (L % 5) * 3) * pitchBias;
            const amp = 0.175 / (1 + L * 0.10);
            let phase = 0;
            const end = Math.min(len, start + lDur);
            for (let i = start; i < end; i++) {
              const p = (i - start) / lDur;
              const freq = f1 + (f0 - f1) * Math.exp(-p * 7.8);
              phase += (2 * Math.PI * freq) / sr;
              const env = Math.exp(-p * 3.8);
              const s = (L % 3 === 0) ? (2 / Math.PI) * Math.asin(Math.sin(phase)) : Math.sin(phase);
              out[i] += s * env * amp;
            }
          }

          // GRUPO 2 (28 capas): Rugido grueso de polvora 12G
          for (let L = 0; L < 28; L++) {
            const start = Math.floor((0.0014 * L + Math.random() * 0.0022) * sr);
            const lDur = Math.floor((0.16 + L * 0.014) * sr);
            const src = (L % 3 === 0) ? white : pink;
            const alphaBase = 0.045 + (L % 9) * 0.055;
            const amp = 0.095;
            let lp = 0;
            const end = Math.min(len, start + lDur);
            for (let i = start; i < end; i++) {
              const p = (i - start) / lDur;
              const alpha = Math.max(0.014, alphaBase * Math.exp(-p * 2.5));
              lp += alpha * (src[i] - lp);
              out[i] += lp * Math.exp(-p * 3.2) * amp;
            }
          }

          // GRUPO 3 (16 capas): Crack ancho de perdigones HP
          for (let L = 0; L < 16; L++) {
            const start = Math.floor((0.0008 * L + Math.random() * 0.002) * sr);
            const lDur = Math.floor((0.012 + Math.random() * 0.025) * sr);
            const src = (L % 3 === 0) ? violet : white;
            const amp = 0.088;
            let prev = 0;
            const end = Math.min(len, start + lDur);
            for (let i = start; i < end; i++) {
              const p = (i - start) / lDur;
              const hp = src[i] - prev * 0.68;
              prev = src[i];
              out[i] += hp * Math.exp(-p * 6.5) * amp;
            }
          }

          // GRUPO 4 (10 capas): FM grave de canon grueso
          for (let L = 0; L < 10; L++) {
            const start = Math.floor((0.0012 * L) * sr);
            const lDur = Math.floor((0.11 + L * 0.012) * sr);
            const fc = (105 + L * 12) * pitchBias;
            const fm = (420 + L * 85) * pitchBias;
            const idx0 = 6.2 + (L % 4) * 1.5;
            const amp = 0.072;
            const end = Math.min(len, start + lDur);
            for (let i = start; i < end; i++) {
              const t = (i - start) / sr;
              const p = (i - start) / lDur;
              const idx = idx0 * Math.exp(-p * 8.5);
              out[i] += Math.sin(2 * Math.PI * fc * t + idx * Math.sin(2 * Math.PI * fm * t)) * Math.exp(-p * 4.8) * amp;
            }
          }

          // GRUPO 5 (12 capas): Mecanica de recamara y culatazo inicial
          for (let L = 0; L < 12; L++) {
            const start = Math.floor((0.016 + L * 0.008 + Math.random() * 0.0025) * sr);
            const lDur = Math.floor((L < 8 ? 0.022 : 0.055) * sr);
            const freq = (1400 + L * 290) * pitchBias;
            const amp = L < 8 ? 0.052 : 0.030;
            const end = Math.min(len, start + lDur);
            for (let i = start; i < end; i++) {
              const t = (i - start) / sr;
              const p = (i - start) / lDur;
              out[i] += Math.sin(2 * Math.PI * freq * t) * Math.exp(-p * 7.8) * amp;
            }
          }

          // GRUPO 6 (10 capas): Reflexiones pesadas urbanas
          for (let L = 0; L < 10; L++) {
            const start = Math.floor((0.024 + L * 0.016 + Math.random() * 0.004) * sr);
            const lDur = Math.floor((0.14 + L * 0.022) * sr);
            let lp = 0;
            const alpha = 0.045 + (L % 4) * 0.03;
            const amp = 0.072 / (1 + L * 0.13);
            const end = Math.min(len, start + lDur);
            for (let i = start; i < end; i++) {
              const p = (i - start) / lDur;
              lp += alpha * (pink[i] - lp);
              out[i] += lp * Math.exp(-p * 3.1) * amp;
            }
          }

          // GRUPO 7 (8 capas): Cola larga retumbante
          for (let L = 0; L < 8; L++) {
            const start = Math.floor((0.065 + L * 0.058) * sr);
            const lDur = Math.floor((0.40 + L * 0.05) * sr);
            let lp = 0;
            const alpha = Math.max(0.011, 0.072 - L * 0.006);
            const amp = 0.062 / (1 + L * 0.15);
            const end = Math.min(len, start + lDur);
            for (let i = start; i < end; i++) {
              const p = (i - start) / lDur;
              lp += alpha * (pink[i] - lp);
              out[i] += lp * Math.exp(-p * 2.5) * amp;
            }
          }

          // Saturacion calida + normalizacion limpia
          let peak = 0;
          for (let i = 0; i < len; i++) {
            const x = Math.tanh(out[i] * 1.65);
            out[i] = x;
            const a = Math.abs(x);
            if (a > peak) peak = a;
          }
          if (peak > 0.001) {
            const norm = 0.93 / peak;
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

        playPumpAction: function () {
          const ctx = this.init();
          if (!ctx) return;
          const now = ctx.currentTime;
          const j = 1 + (Math.random() * 2 - 1) * this.variationAmt;
          const nodes = [];

          // Primer "CHK" (corredera atras + eyeccion)
          const t1 = now;
          const n1 = ctx.createBufferSource();
          n1.buffer = this.shotBuffers[0];
          const bp1 = ctx.createBiquadFilter();
          bp1.type = "bandpass";
          bp1.frequency.value = 1850 * j;
          bp1.Q.value = 2.8;
          const g1 = ctx.createGain();
          g1.gain.setValueAtTime(0.001, t1);
          g1.gain.linearRampToValueAtTime(0.45, t1 + 0.015);
          g1.gain.exponentialRampToValueAtTime(0.001, t1 + 0.085);
          n1.connect(bp1);
          bp1.connect(g1);
          g1.connect(this.compressor);
          n1.start(t1, 0.02, 0.09);
          nodes.push(n1, bp1, g1);

          // Clic metalico de cierre
          const c1 = ctx.createOscillator();
          c1.type = "triangle";
          c1.frequency.setValueAtTime(2400 * j, t1 + 0.02);
          c1.frequency.exponentialRampToValueAtTime(880 * j, t1 + 0.05);
          const cg1 = ctx.createGain();
          cg1.gain.setValueAtTime(0.22, t1 + 0.02);
          cg1.gain.exponentialRampToValueAtTime(0.001, t1 + 0.055);
          c1.connect(cg1);
          cg1.connect(this.compressor);
          c1.start(t1 + 0.02);
          c1.stop(t1 + 0.06);
          nodes.push(c1, cg1);

          // Segundo "CHK" (corredera adelante + bloqueo)
          const t2 = now + 0.145;
          const n2 = ctx.createBufferSource();
          n2.buffer = this.shotBuffers[1 % this.shotBuffers.length];
          const bp2 = ctx.createBiquadFilter();
          bp2.type = "bandpass";
          bp2.frequency.value = 2250 * j;
          bp2.Q.value = 3.2;
          const g2 = ctx.createGain();
          g2.gain.setValueAtTime(0.001, t2);
          g2.gain.linearRampToValueAtTime(0.52, t2 + 0.012);
          g2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.085);
          n2.connect(bp2);
          bp2.connect(g2);
          g2.connect(this.compressor);
          n2.start(t2, 0.015, 0.09);
          nodes.push(n2, bp2, g2);

          const c2 = ctx.createOscillator();
          c2.type = "square";
          c2.frequency.setValueAtTime(1650 * j, t2 + 0.018);
          c2.frequency.exponentialRampToValueAtTime(620 * j, t2 + 0.045);
          const lp2 = ctx.createBiquadFilter();
          lp2.type = "lowpass";
          lp2.frequency.value = 3200;
          const cg2 = ctx.createGain();
          cg2.gain.setValueAtTime(0.14, t2 + 0.018);
          cg2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.05);
          c2.connect(lp2);
          lp2.connect(cg2);
          cg2.connect(this.compressor);
          c2.start(t2 + 0.018);
          c2.stop(t2 + 0.055);
          nodes.push(c2, lp2, cg2);

          window.setTimeout(function () {
            for (let i = 0; i < nodes.length; i++) {
              try { nodes[i].disconnect(); } catch (e) {}
            }
          }, 360);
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

          // Reactiva la cola larga sin cortar disparos anteriores
          this.tailOut.gain.cancelScheduledValues(now);
          this.tailOut.gain.setTargetAtTime(0.64, now, 0.015);
          this.tailLp.frequency.cancelScheduledValues(now);
          this.tailLp.frequency.setTargetAtTime(1950, now, 0.02);

          const jitter = 1 + (Math.random() * 2 - 1) * this.variationAmt;
          const voiceScale = 0.94 / Math.pow(Math.max(1, this.activeVoices + 1), 0.16);

          const src = ctx.createBufferSource();
          src.buffer = this.shotBuffers[idx];
          src.playbackRate.value = jitter;

          const lowBoost = ctx.createBiquadFilter();
          lowBoost.type = "lowshelf";
          lowBoost.frequency.value = 180;
          lowBoost.gain.value = 5.5;

          const flt = ctx.createBiquadFilter();
          flt.type = "lowpass";
          flt.frequency.setValueAtTime(4800 * jitter, now);
          flt.frequency.exponentialRampToValueAtTime(980 * jitter, now + 0.55);

          const vGain = ctx.createGain();
          vGain.gain.setValueAtTime(voiceScale, now);

          // Sub-drop fisico de impacto 12G
          const sub = ctx.createOscillator();
          sub.type = "sine";
          sub.frequency.setValueAtTime(135 * jitter, now);
          sub.frequency.exponentialRampToValueAtTime(28 * jitter, now + 0.09);

          const subGain = ctx.createGain();
          subGain.gain.setValueAtTime(voiceScale * 0.52, now);
          subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

          src.connect(lowBoost);
          lowBoost.connect(flt);
          flt.connect(vGain);
          vGain.connect(this.compressor);
          vGain.connect(this.tailBus);

          sub.connect(subGain);
          subGain.connect(this.compressor);

          src.start(now);
          sub.start(now);
          sub.stop(now + 0.21);

          this.activeVoices++;
          this.totalShots++;
          

          const self = this;
          if (this.autoPump) {
            window.clearTimeout(this.pumpTimer);
            this.pumpTimer = window.setTimeout(function () {
              self.playPumpAction();
            }, 310);
          }

          const cleanupMs = Math.ceil((Math.max(1.3, tail) + 0.5) * 1000);
          window.setTimeout(function () {
            try { src.disconnect(); } catch (e) {}
            try { lowBoost.disconnect(); } catch (e) {}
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
          window.clearTimeout(this.tailTimer);
          this.fireShot();
          const intervalMs = Math.max(360, Math.round(60000 / this.rpm));
          const self = this;
          this.fireInterval = window.setInterval(function () {
            if (self.isHeld) self.fireShot();
          }, intervalMs);
          
        },

        releaseTrigger: function () {
          if (!this.isHeld) return;
          this.isHeld = false;
          window.clearInterval(this.fireInterval);
          this.fireInterval = null;

          if (this.ctx && this.tailOut && this.tailLp) {
            const now = this.ctx.currentTime;
            const fade = Math.max(0.65, this.tailSec);
            this.tailLp.frequency.cancelScheduledValues(now);
            this.tailLp.frequency.setValueAtTime(Math.max(260, this.tailLp.frequency.value), now);
            this.tailLp.frequency.exponentialRampToValueAtTime(210, now + fade);

            this.tailOut.gain.cancelScheduledValues(now);
            this.tailOut.gain.setValueAtTime(Math.max(0.05, this.tailOut.gain.value), now);
            this.tailOut.gain.setTargetAtTime(0.02, now, fade * 0.45);
          }

          
          
        }
      };

  global.Shotgun100Layers = ShotgunEngine;
})(typeof window !== "undefined" ? window : globalThis);
