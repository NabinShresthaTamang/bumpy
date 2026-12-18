/* ═══════════════════════════════════════════════════════════════
   BUMPY: THE LAST FROG — synthesized swamp sounds
   Everything is generated with the Web Audio API: no audio files.
   A tiny pentatonic sequencer scores each act; sounds are short
   synthesized one-shots that never block the game loop.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const MUSIC = {
    title: {
      bpm: 76, wave: "triangle", root: 62,
      scale: [0, 2, 3, 5, 7, 10, 12, 14],
      melody: [0, 2, 4, 2, 5, 4, 2, null, 0, 3, 4, 6, 5, 4, 2, null],
      bass: [0, null, null, null, 7, null, null, null, 3, null, null, null, 5, null, 7, null],
      octave: 12, sparkle: true, perc: false, stepDiv: 2
    },
    calm: {
      bpm: 82, wave: "triangle", root: 62,
      scale: [0, 2, 3, 5, 7, 10, 12, 14],
      melody: [0, 2, 4, 2, 5, 4, 2, 4, 6, 5, 4, 2, 3, 4, 2, null],
      bass: [0, null, null, 4, 7, null, null, 4, 3, null, 5, null, 7, null, 5, null],
      octave: 12, sparkle: true, perc: false, stepDiv: 2
    },
    tense: {
      bpm: 96, wave: "triangle", root: 62,
      scale: [0, 2, 3, 5, 7, 8, 11, 12, 14],
      melody: [0, 3, 2, 3, 5, 4, 3, null, 0, 3, 4, 6, 7, 6, 5, 3],
      bass: [0, null, 0, null, 3, null, 0, null, 5, null, 4, null, 3, null, 2, null],
      octave: 12, sparkle: false, perc: true, stepDiv: 4
    },
    boss: {
      bpm: 118, wave: "sawtooth", root: 60,
      scale: [0, 1, 3, 5, 7, 8, 10, 12, 13],
      melody: [0, 0, 3, 0, 4, 3, 2, 0, 5, 5, 4, 3, 2, 3, 1, 0, 0, 0, 3, 0, 4, 3, 2, 4, 5, 6, 5, 4, 3, 2, 1, 0],
      bass: [0, null, 0, null, 1, null, 0, null, 3, null, 3, null, 2, null, 1, null, 0, null, 0, null, 1, null, 0, null, 4, null, 3, null, 2, null, 1, null],
      octave: 12, sparkle: false, perc: true, stepDiv: 4
    },
    dawn: {
      bpm: 68, wave: "sine", root: 65,
      scale: [0, 2, 4, 7, 9, 12, 14],
      melody: [0, null, 2, 4, null, 3, 2, null, 0, null, 4, 5, null, 4, 2, null],
      bass: [0, null, null, null, 5, null, null, null, 3, null, null, null, 4, null, null, null],
      octave: 12, sparkle: true, perc: false, stepDiv: 2
    }
  };

  const Audio = {
    ctx: null, master: null, musicGain: null, sfxGain: null, noiseBuf: null,
    muted: false, ducked: false, mode: null, timer: null, step: 0, nextTime: 0,

    init() {
      if (this.ctx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.82;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.68;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.9;
      this.sfxGain.connect(this.master);
      // one second of noise for whooshes and thumps
      const len = Math.floor(this.ctx.sampleRate * 1.0);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return true;
    },

    unlock() {
      if (!this.init()) return;
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      this._startScheduler();
    },

    setMuted(m) {
      this.muted = !!m;
      if (this.ctx) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(m ? 0 : 0.82, now, 0.03);
      }
    },

    setDucked(d) {
      this.ducked = !!d;
      if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime(d ? 0.4 : 0.68, this.ctx.currentTime, 0.1);
      }
    },

    setMusic(mode) {
      this.mode = mode || null;
      if (!this.ctx) return;
      if (this.mode) {
        this.step = 0;
        this.nextTime = this.ctx.currentTime + 0.1;
        this._startScheduler();
      }
    },

    _startScheduler() {
      if (this.timer || !this.ctx) return;
      this.nextTime = Math.max(this.nextTime, this.ctx.currentTime + 0.06);
      this.timer = setInterval(() => this._schedule(), 90);
    },

    _schedule() {
      if (!this.ctx || !this.mode) return;
      const cfg = MUSIC[this.mode];
      if (!cfg) return;
      if (this.nextTime < this.ctx.currentTime - 0.5) this.nextTime = this.ctx.currentTime + 0.05;
      const stepDur = 60 / cfg.bpm / cfg.stepDiv;
      let guard = 0;
      while (this.nextTime < this.ctx.currentTime + 0.2 && guard++ < 32) {
        const i = this.step % cfg.melody.length;
        const mi = cfg.melody[i];
        if (mi !== null && mi !== undefined) {
          const semis = cfg.scale[mi % cfg.scale.length] + (mi >= cfg.scale.length ? 12 : 0);
          const freq = this._midi(cfg.root + semis + 12);
          this._pluck(freq, this.nextTime, stepDur * 2.2, 0.055, cfg.wave);
          if (cfg.sparkle && (i % 4 === 2 || i === 10)) {
            this._pluck(freq * 2, this.nextTime + stepDur * 0.5, stepDur * 1.2, 0.016, "sine");
          }
        }
        // gentle upper harmony on off-beats for acts 2 and 3
        if (this.mode === "tense" || this.mode === "boss") {
          const hi = cfg.melody[(i + 2) % cfg.melody.length];
          if (hi !== null && hi !== undefined && i % 4 === 2) {
            const semis = cfg.scale[hi % cfg.scale.length];
            this._pluck(this._midi(cfg.root + semis + 24), this.nextTime, stepDur * 1.2, 0.013, "sine");
          }
        }
        const bi = cfg.bass[i % cfg.bass.length];
        if (bi !== null && bi !== undefined) {
          const bf = this._midi(cfg.root - 24 + bi);
          this._bass(bf, this.nextTime, stepDur * 3.2, this.mode === "boss" ? 0.14 : 0.1);
        }
        if (cfg.perc) {
          const every = this.mode === "boss" ? 2 : 4;
          if (i % every === 0) this._hat(this.nextTime, 0.028, 5200);
          if (this.mode === "boss" && i % 8 === 4) this._thump(this.nextTime, 0.08);
        }
        this.nextTime += stepDur;
        this.step++;
      }
    },

    _midi(n) { return 440 * Math.pow(2, (n - 69) / 12); },

    /* ── low-level tone helpers ── */
    _osc(dest, type, freq, start, dur, vol, opts) {
      opts = opts || {};
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(Math.max(20, freq), start);
      if (opts.endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), start + dur);
      const attack = opts.attack != null ? opts.attack : 0.008;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), start + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      let node = g;
      if (opts.lowpass) {
        const f = this.ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = opts.lowpass;
        f.Q.value = 0.7;
        g.connect(f);
        node = f;
      }
      o.connect(g);
      node.connect(dest);
      o.start(start);
      o.stop(start + dur + 0.04);
    },
    _noise(dest, start, dur, vol, type, freq, q, endFreq) {
      const s = this.ctx.createBufferSource();
      s.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = type || "bandpass";
      f.frequency.setValueAtTime(freq || 1000, start);
      if (endFreq) f.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
      f.Q.value = q || 0.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), start + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      s.connect(f); f.connect(g); g.connect(dest);
      s.start(start, Math.random() * 0.4, dur + 0.04);
    },

    _pluck(freq, start, dur, vol, wave) {
      this._osc(this.musicGain, wave || "triangle", freq, start, dur, vol, { attack: 0.01, lowpass: 2600 });
    },
    _bass(freq, start, dur, vol) {
      this._osc(this.musicGain, "sine", freq, start, dur, vol, { attack: 0.025, lowpass: 380 });
      this._osc(this.musicGain, "triangle", freq * 0.5, start, dur, vol * 0.35, { attack: 0.02, lowpass: 240 });
    },
    _hat(start, vol, freq) {
      this._noise(this.musicGain, start, 0.045, vol, "highpass", freq || 5000, 0.5);
    },
    _thump(start, vol) {
      this._osc(this.musicGain, "sine", 94, start, 0.16, vol, { endFreq: 44, attack: 0.005 });
    },

    /* ── one-shots ── */
    play(name) {
      if (!this.ctx || this.muted) return;
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      const t = this.ctx.currentTime + 0.008;
      const out = this.sfxGain;
      switch (name) {
        case "ui":
          this._osc(out, "sine", 620, t, 0.085, 0.07, { endFreq: 840, attack: 0.004 });
          break;
        case "back":
          this._osc(out, "sine", 480, t, 0.1, 0.06, { endFreq: 310, attack: 0.004 });
          break;
        case "lick":
          this._noise(out, t, 0.095, 0.085, "bandpass", 1700, 1.2, 3200);
          this._osc(out, "sine", 540, t, 0.075, 0.055, { endFreq: 940, attack: 0.003 });
          break;
        case "catch": {
          this._osc(out, "sine", 380, t, 0.11, 0.14, { endFreq: 190, attack: 0.004 });
          this._osc(out, "triangle", 220, t + 0.075, 0.13, 0.1, { endFreq: 520, attack: 0.01 });
          this._osc(out, "sine", 1040, t + 0.045, 0.09, 0.045, { endFreq: 1400, attack: 0.004 });
          break;
        }
        case "egg":
          this._osc(out, "sine", 760, t, 0.075, 0.09, { endFreq: 1120, attack: 0.004 });
          this._osc(out, "triangle", 1140, t + 0.05, 0.06, 0.035, { endFreq: 1520, attack: 0.003 });
          break;
        case "miss":
          this._osc(out, "triangle", 160, t, 0.13, 0.085, { endFreq: 78, attack: 0.006 });
          this._noise(out, t, 0.06, 0.035, "lowpass", 480, 0.7);
          break;
        case "crack":
          this._noise(out, t, 0.13, 0.16, "bandpass", 1900, 0.8, 700);
          this._osc(out, "square", 310, t, 0.085, 0.055, { endFreq: 170, attack: 0.003 });
          break;
        case "pod":
          this._noise(out, t, 0.28, 0.2, "lowpass", 900, 0.9, 240);
          this._osc(out, "sawtooth", 190, t, 0.24, 0.085, { endFreq: 62, attack: 0.004, lowpass: 600 });
          this._osc(out, "sine", 420, t + 0.03, 0.2, 0.05, { endFreq: 130, attack: 0.01 });
          break;
        case "heft": {
          const notes = [523.25, 659.25, 783.99, 1046.5];
          notes.forEach((f, i) => this._osc(out, "triangle", f, t + i * 0.065, 0.2, 0.075, { attack: 0.005 }));
          this._osc(out, "sine", 130.81, t, 0.35, 0.1, { endFreq: 196, attack: 0.01 });
          break;
        }
        case "combo":
          this._osc(out, "triangle", 880, t, 0.08, 0.04, { endFreq: 1320, attack: 0.004 });
          break;
        case "queenHit":
          this._osc(out, "sawtooth", 130, t, 0.22, 0.12, { endFreq: 52, attack: 0.004, lowpass: 500 });
          this._noise(out, t, 0.16, 0.15, "bandpass", 760, 0.7, 300);
          this._osc(out, "triangle", 620, t + 0.02, 0.11, 0.05, { endFreq: 310, attack: 0.004 });
          break;
        case "queenEnrage":
          this._osc(out, "sawtooth", 110, t, 0.65, 0.1, { endFreq: 62, attack: 0.02, lowpass: 520 });
          this._osc(out, "square", 330, t, 0.5, 0.045, { endFreq: 196, attack: 0.015, lowpass: 900 });
          this._noise(out, t, 0.5, 0.1, "bandpass", 900, 0.7, 240);
          break;
        case "queenSpent":
          this._osc(out, "triangle", 494, t, 0.55, 0.1, { endFreq: 123, attack: 0.01 });
          this._osc(out, "sine", 659, t + 0.12, 0.4, 0.06, { endFreq: 220, attack: 0.01 });
          this._noise(out, t, 0.42, 0.09, "lowpass", 1400, 0.7, 220);
          break;
        case "pulse":
          this._osc(out, "sine", 86, t, 0.34, 0.16, { endFreq: 48, attack: 0.01 });
          this._noise(out, t, 0.3, 0.085, "bandpass", 320, 0.8, 110);
          break;
        case "warn":
          this._osc(out, "triangle", 300, t, 0.14, 0.07, { endFreq: 240, attack: 0.01 });
          this._osc(out, "triangle", 300, t + 0.17, 0.14, 0.055, { endFreq: 220, attack: 0.01 });
          break;
        case "gulp":
          this._osc(out, "sine", 150, t, 0.2, 0.16, { endFreq: 64, attack: 0.01 });
          break;
        case "win": {
          const seq = [392, 523.25, 659.25, 783.99, 1046.5, 1318.5];
          seq.forEach((f, i) => {
            this._osc(out, "triangle", f, t + i * 0.11, i === seq.length - 1 ? 0.7 : 0.28, 0.1, { attack: 0.005 });
          });
          this._osc(out, "sine", 130.81, t, 0.8, 0.14, { endFreq: 196, attack: 0.02 });
          break;
        }
        case "lose": {
          const seq = [392, 349.23, 293.66, 261.63, 196];
          seq.forEach((f, i) => {
            this._osc(out, "triangle", f, t + i * 0.16, i === seq.length - 1 ? 0.8 : 0.32, 0.095, { attack: 0.012, lowpass: 1600 });
          });
          this._osc(out, "sine", 98, t, 0.9, 0.12, { endFreq: 49, attack: 0.02 });
          break;
        }
        case "choice":
          this._osc(out, "sine", 523.25, t, 0.5, 0.07, { attack: 0.02 });
          this._osc(out, "sine", 783.99, t + 0.14, 0.55, 0.055, { attack: 0.02 });
          break;
        default:
          break;
      }
    }
  };

  window.BumpyAudio = Audio;
})();
