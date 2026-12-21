// audio.js — synthesized WebAudio effects for The Lumen Archive.
// No audio files, no network: every sound is oscillators and filtered
// noise generated at runtime. Sound starts on the first user gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.rainGain = null;
  }

  ensure() {
    if (this.ctx || typeof window === 'undefined') return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.rainGain) this.rainGain.gain.value = this.enabled ? 0.035 : 0;
    if (this.enabled) this.click();
    return this.enabled;
  }

  tone(freq, dur = 0.12, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur = 0.2, gain = 0.08, freq = 900, when = 0) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start(t0);
  }

  click() { this.tone(660, 0.05, 'triangle', 0.06); }
  hover() { this.tone(880, 0.03, 'sine', 0.015); }
  keyBeep(digit) { this.tone(520 + digit * 40, 0.09, 'square', 0.045); }
  denied() {
    this.tone(160, 0.18, 'sawtooth', 0.07);
    this.tone(120, 0.22, 'sawtooth', 0.07, 0.1);
  }
  unlock() {
    this.noise(0.08, 0.1, 2400);
    this.tone(392, 0.14, 'triangle', 0.1, 0.06);
    this.tone(587, 0.2, 'triangle', 0.1, 0.16);
  }
  success() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.09, i * 0.09));
  }
  bell(count = 1) {
    for (let i = 0; i < count; i += 1) {
      this.tone(740, 0.9, 'sine', 0.1, i * 0.55);
      this.tone(1108, 0.6, 'sine', 0.04, i * 0.55);
    }
  }
  splash() { this.noise(0.45, 0.1, 500); }
  spark() { this.noise(0.16, 0.12, 3200); this.tone(1400, 0.1, 'square', 0.04, 0, 300); }
  radioStatic() { this.noise(0.7, 0.06, 1600); }
  thunder() {
    this.noise(1.4, 0.12, 110);
    this.tone(52, 1.2, 'sine', 0.1, 0, 38);
  }

  /** Looping filtered-noise rain ambience, started after a user gesture. */
  startRain() {
    if (this.rainGain) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28; // soften into rainfall
      data[i] = last * 0.8;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = this.enabled ? 0.035 : 0;
    src.connect(filter).connect(this.rainGain).connect(ctx.destination);
    src.start();
  }
}
