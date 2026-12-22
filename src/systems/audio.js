// Cornell McGraw Tower default opening motif ("Far Above Cayuga's Waters")
const DEFAULT_CHIMES = [493.88, 493.88, 523.25, 587.33, 493.88, 440.0, 392.0];

// Classic 5-partial bronze carillon spectrum (hum, prime, minor-third tierce, quint, nominal)
const CARILLON_PARTIALS = [
  { ratio: 0.5,    amp: 0.22, decay: 2.6 },
  { ratio: 1.0,    amp: 0.34, decay: 2.2 },
  { ratio: 1.1892, amp: 0.18, decay: 1.55 },
  { ratio: 1.5,    amp: 0.14, decay: 1.15 },
  { ratio: 2.0,    amp: 0.16, decay: 0.85 },
];

const MCGRAW_TOWER_X = -36.35;
const MCGRAW_TOWER_Z = 47.79;

export class AudioEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.masterGain = null;
    this.jetGain = null;
    this.jetFilter = null;
    this.jetSubOsc = null;
    this.jetSubGain = null;
    this.rainGain = null;
    this.windGain = null;
    this.windFilter = null;
    this._noiseBuf = null;
    this._lastChimeHour = -1;
    this._ambientCheckAccum = 0;

    this._bindGestureUnlock();
  }

  _bindGestureUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      this._ensure();
    };
    window.addEventListener('pointerdown', unlock, { passive: true, once: true });
    window.addEventListener('keydown', unlock, { passive: true, once: true });
  }

  _ensure() {
    if (!this.enabled) return false;
    if (!this.ctx) {
      if (typeof window === 'undefined') return false;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 1 : 0;
      this.masterGain.connect(this.ctx.destination);
      this._setupContinuous();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _setupContinuous() {
    // Shared 2-second white noise buffer for jetpack, rain, wind, and foley
    const bufSize = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;

    // 1. Jetpack thruster noise bus (modulated bandpass + sub-rumble oscillator)
    const jetSrc = this.ctx.createBufferSource();
    jetSrc.buffer = buf;
    jetSrc.loop = true;
    this.jetFilter = this.ctx.createBiquadFilter();
    this.jetFilter.type = 'bandpass';
    this.jetFilter.frequency.value = 220;
    this.jetFilter.Q.value = 1.15;
    this.jetGain = this.ctx.createGain();
    this.jetGain.gain.value = 0;
    jetSrc.connect(this.jetFilter).connect(this.jetGain).connect(this.masterGain);
    jetSrc.start();

    this.jetSubOsc = this.ctx.createOscillator();
    this.jetSubOsc.type = 'triangle';
    this.jetSubOsc.frequency.value = 58;
    const subFilter = this.ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.value = 160;
    this.jetSubGain = this.ctx.createGain();
    this.jetSubGain.gain.value = 0;
    this.jetSubOsc.connect(subFilter).connect(this.jetSubGain).connect(this.masterGain);
    this.jetSubOsc.start();

    // 2. Rain ambiance bus
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = buf;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = 1100;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(rainFilter).connect(this.rainGain).connect(this.masterGain);
    rainSrc.start();

    // 3. High-speed / high-altitude wind-rush bus
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 320;
    this.windFilter.Q.value = 0.85;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    windSrc.connect(this.windFilter).connect(this.windGain).connect(this.masterGain);
    windSrc.start();
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.enabled ? 1 : 0, now, 0.04);
      if (this.enabled && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    return this.enabled;
  }

  setJetpackThrust(level, boost = false) {
    if (!this.ctx || !this.jetGain) return;
    const lvl = Math.max(0, Math.min(1, level || 0));
    const now = this.ctx.currentTime;
    const target = this.enabled ? Math.min(0.2, lvl * (boost ? 0.19 : 0.15)) : 0;
    this.jetGain.gain.setTargetAtTime(target, now, 0.07);

    if (this.jetFilter) {
      const freq = 220 + lvl * 380 + (boost ? 220 : 0);
      this.jetFilter.frequency.setTargetAtTime(freq, now, 0.08);
    }
    if (this.jetSubOsc && this.jetSubGain) {
      const subFreq = 58 + lvl * 28 + (boost ? 19 : 0);
      const subTarget = this.enabled && lvl > 0.02
        ? Math.min(0.075, lvl * (boost ? 0.075 : 0.055))
        : 0;
      this.jetSubOsc.frequency.setTargetAtTime(subFreq, now, 0.09);
      this.jetSubGain.gain.setTargetAtTime(subTarget, now, 0.08);
    }
  }

  setRainLevel(level) {
    if (!this.ctx || !this.rainGain) return;
    const lvl = Math.max(0, Math.min(1, level || 0));
    const target = this.enabled ? lvl * 0.055 : 0;
    this.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
  }

  setWindLevel(level) {
    if (!this.ctx || !this.windGain) return;
    const lvl = Math.max(0, Math.min(1, level || 0));
    const now = this.ctx.currentTime;
    const target = this.enabled ? lvl * 0.075 : 0;
    this.windGain.gain.setTargetAtTime(target, now, 0.14);
    if (this.windFilter) {
      this.windFilter.frequency.setTargetAtTime(260 + lvl * 680, now, 0.15);
    }
  }

  playChimes(notes = DEFAULT_CHIMES, gainScale = 1) {
    if (!this._ensure()) return;
    const now = this.ctx.currentTime;
    const scale = Math.max(0.02, Math.min(1.2, gainScale));
    const strikeStep = 0.42;

    notes.forEach((freq, idx) => {
      const t0 = now + idx * strikeStep;
      const bellBus = this.ctx.createGain();
      bellBus.gain.value = 0.26 * scale;
      bellBus.connect(this.masterGain);

      // 5 bronze carillon partials with staggered exponential decay
      for (let i = 0; i < CARILLON_PARTIALS.length; i++) {
        const p = CARILLON_PARTIALS[i];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i === 0 ? 'sine' : (i === 4 ? 'triangle' : 'sine');
        osc.frequency.setValueAtTime(freq * p.ratio, t0);

        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(p.amp, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + p.decay);

        osc.connect(g).connect(bellBus);
        osc.start(t0);
        osc.stop(t0 + p.decay + 0.05);
      }

      // Brief metallic clapper strike transient
      if (this._noiseBuf) {
        const clapper = this.ctx.createBufferSource();
        clapper.buffer = this._noiseBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(Math.min(4200, freq * 3.5), t0);
        bp.Q.value = 2.6;
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(0.0001, t0);
        cg.gain.exponentialRampToValueAtTime(0.16, t0 + 0.004);
        cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045);

        clapper.connect(bp).connect(cg).connect(bellBus);
        clapper.start(t0, Math.random() * 1.5, 0.06);
      }
    });
  }

  updateAmbient(playerPos, dt) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.enabled || !playerPos) return;
    this._ambientCheckAccum += dt;
    if (this._ambientCheckAccum < 1.0) return;
    this._ambientCheckAccum = 0;

    const now = new Date();
    if (now.getMinutes() === 0 && now.getSeconds() < 10) {
      const hourKey = now.getFullYear() * 1000000 + now.getMonth() * 10000 + now.getDate() * 100 + now.getHours();
      if (this._lastChimeHour !== hourKey) {
        this._lastChimeHour = hourKey;
        const dist = Math.hypot(playerPos.x - MCGRAW_TOWER_X, playerPos.z - MCGRAW_TOWER_Z);
        const atten = Math.max(0.06, Math.min(1, 1 / (1 + dist / 140)));
        this.playChimes(DEFAULT_CHIMES, atten);
      }
    }
  }

  playFootstep(isSprint = false) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.enabled) return;
    const now = this.ctx.currentTime;
    const variance = 0.88 + Math.random() * 0.24;
    const vol = isSprint ? 0.075 : 0.045;

    // Soft low-end heel thump
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime((isSprint ? 120 : 102) * variance, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.055);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);

    // Filtered gravel/shoe scuff burst
    if (this._noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime((isSprint ? 920 : 720) * variance, now);
      bp.Q.value = 1.4;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.exponentialRampToValueAtTime(vol * 0.7, now + 0.008);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      src.connect(bp).connect(ng).connect(this.masterGain);
      src.start(now, Math.random() * 1.5, 0.06);
    }
  }

  playJump(isJetpack = false) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.enabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isJetpack ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isJetpack ? 115 : 135, now);
    osc.frequency.exponentialRampToValueAtTime(isJetpack ? 320 : 245, now + (isJetpack ? 0.16 : 0.11));
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(isJetpack ? 0.095 : 0.065, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (isJetpack ? 0.19 : 0.13));
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.21);

    if (this._noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isJetpack ? 480 : 650, now);
      bp.frequency.exponentialRampToValueAtTime(isJetpack ? 1100 : 950, now + 0.14);
      bp.Q.value = 1.1;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.exponentialRampToValueAtTime(isJetpack ? 0.09 : 0.035, now + 0.015);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + (isJetpack ? 0.18 : 0.1));
      src.connect(bp).connect(ng).connect(this.masterGain);
      src.start(now, Math.random() * 1.4, 0.2);
    }
  }

  playLand(impactSpeed = 8) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.enabled) return;
    const now = this.ctx.currentTime;
    const intensity = Math.max(0.2, Math.min(1, Math.abs(impactSpeed) / 18));

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(108, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.11 * intensity, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);

    if (this._noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520 + intensity * 380, now);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.exponentialRampToValueAtTime(0.065 * intensity, now + 0.008);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      src.connect(lp).connect(ng).connect(this.masterGain);
      src.start(now, Math.random() * 1.5, 0.1);
    }
  }

  playHorn() {
    if (!this._ensure()) return;
    const now = this.ctx.currentTime;
    [349.23, 440].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(g).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.35);
    });
  }

  playPickup() {
    this.playChimes([523.25, 659.25, 783.99]);
  }
}
