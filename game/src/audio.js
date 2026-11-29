// Procedural Web Audio: every sound is synthesized (oscillator + gain + filter),
// no audio files, no network. The AudioContext is created lazily on the first
// keydown/mousedown — never at boot, never in shot mode. Every call guards a
// missing context so headless/screenshot runs never throw.
import { createRandom } from './random.js';
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.drone = null;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 0.5);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      const rng = createRandom(0x5eed);
      for (let i = 0; i < len; i += 1) data[i] = rng() * 2 - 1;
    } catch { this.ctx = null; }
  }

  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); }
  suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }

  tone(type, fromHz, toHz, seconds, gainValue, when = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, fromHz), t0);
    if (toHz !== fromHz) osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), t0 + seconds);
    gain.gain.setValueAtTime(gainValue, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  noise(seconds, filterHz, q, gainValue, sweepTo = null) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterHz, t0);
    if (sweepTo !== null) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + seconds);
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
    src.stop(t0 + seconds + 0.02);
  }

  clash() { if (!this.ctx) return; this.tone('triangle', 440, 1200, 0.12, 0.5); this.noise(0.12, 2000, 8, 0.4); }
  lightHit() { if (!this.ctx) return; this.tone('triangle', 440, 1000, 0.09, 0.3); this.noise(0.08, 2200, 8, 0.25); }
  heavyHit() { if (!this.ctx) return; this.tone('triangle', 300, 900, 0.18, 0.55); this.noise(0.16, 1400, 6, 0.4); }
  deflect() { if (!this.ctx) return; this.tone('sine', 1800, 1800, 0.08, 0.4); this.noise(0.05, 3200, 9, 0.2); }
  guardBreak() { if (!this.ctx) return; this.tone('sine', 110, 35, 0.6, 0.9); }
  overclock() { if (!this.ctx) return; this.tone('sine', 110, 35, 0.6, 0.9); this.noise(0.4, 900, 4, 0.3); }
  ko() { if (!this.ctx) return; this.tone('sine', 110, 35, 0.8, 0.9); this.noise(0.8, 700, 3, 0.5); }
  uiTick() { if (!this.ctx) return; this.tone('square', 800, 800, 0.03, 0.15); }
  jump() { if (!this.ctx) return; this.noise(0.15, 400, 2, 0.25, 1600); }
  dash() { if (!this.ctx) return; this.noise(0.15, 500, 2, 0.25, 1800); }

  startDrone() {
    if (!this.ctx || this.drone) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 55;
    gain.gain.value = 0.05;
    osc.connect(gain).connect(this.master);
    osc.start();
    this.drone = { osc, gain };
  }
  stopDrone() {
    if (!this.drone) return;
    try { this.drone.osc.stop(); } catch { /* already stopped */ }
    this.drone = null;
  }
}
