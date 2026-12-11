export class AudioEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.jetGain = null;
    this.rainGain = null;
  }

  _ensure() {
    if (!this.enabled) return false;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this._setupContinuous();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _setupContinuous() {
    // Soft filtered noise for jetpack thruster + rain ambiance
    const bufSize = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    const jetSrc = this.ctx.createBufferSource();
    jetSrc.buffer = buf;
    jetSrc.loop = true;
    const jetFilter = this.ctx.createBiquadFilter();
    jetFilter.type = 'bandpass';
    jetFilter.frequency.value = 280;
    jetFilter.Q.value = 1.2;
    this.jetGain = this.ctx.createGain();
    this.jetGain.gain.value = 0;
    jetSrc.connect(jetFilter).connect(this.jetGain).connect(this.ctx.destination);
    jetSrc.start();

    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = buf;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = 1100;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(rainFilter).connect(this.rainGain).connect(this.ctx.destination);
    rainSrc.start();
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled && this.jetGain) {
      this.jetGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    return this.enabled;
  }

  setJetpackThrust(level) {
    if (!this.ctx || !this.jetGain) return;
    const target = this.enabled ? Math.min(0.18, level * 0.16) : 0;
    this.jetGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  setRainLevel(level) {
    if (!this.ctx || !this.rainGain) return;
    const target = this.enabled ? level * 0.055 : 0;
    this.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
  }

  playChimes(notes = [392, 440, 493.88, 587.33, 523.25]) {
    if (!this._ensure()) return;
    const now = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      overtone.type = 'triangle';
      osc.frequency.value = freq;
      overtone.frequency.value = freq * 2.0;

      const t0 = now + idx * 0.36;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.14, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.4);

      osc.connect(gain);
      overtone.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      overtone.start(t0);
      osc.stop(t0 + 1.45);
      overtone.stop(t0 + 1.45);
    });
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
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    });
  }

  playPickup() {
    this.playChimes([523.25, 659.25, 783.99]);
  }
}
