/**
 * Synthesized Live Web Audio Firecracker Engine
 * Zero external sound files: compressor, 2s white-noise buffer, launch whistle + hiss,
 * stereo-panned burst thump, low-pass rumble, high-pass crack, and delayed crackling pops.
 */

class FirecrackerAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.noiseBuffer = null;
    this.enabled = false;
    this.timers = new Set();
  }

  init() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.2;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.22;

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // 2 second white-noise buffer
      const length = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (this.enabled) {
      this.init();
    } else {
      this.clearTimers();
    }
  }

  clearTimers() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers.clear();
  }

  createPanner(panVal) {
    if (!this.ctx) return this.masterGain;
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, panVal));
      panner.connect(this.masterGain);
      return panner;
    }
    return this.masterGain;
  }

  playLaunch(xNorm, flightDur) {
    if (!this.enabled) return;
    const ctx = this.init();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const dest = this.createPanner((xNorm - 0.5) * 1.6);

    // 55% get a rising sine whistle
    if (Math.random() < 0.55) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const f0 = 700 + Math.random() * 300;
      const f1 = 1800 + Math.random() * 900;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + flightDur);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.035, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0005, now + flightDur);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + flightDur + 0.04);
    }

    // Band-pass noise hiss 2.5 -> 5 kHz
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2500, now);
    bp.frequency.exponentialRampToValueAtTime(5000, now + flightDur);
    bp.Q.value = 1.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + flightDur);

    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start(now);
    src.stop(now + flightDur + 0.05);
  }

  playBurst(xNorm, yNorm, isWillow) {
    if (!this.enabled) return;
    const ctx = this.init();
    if (!ctx || !this.noiseBuffer) return;

    const distanceDelayMs = (0.04 + yNorm * 0.18) * 1000;
    const distanceGain = 1 - yNorm * 0.35;

    const tId = setTimeout(() => {
      this.timers.delete(tId);
      if (!this.enabled || !this.ctx || this.ctx.state === 'closed') return;

      const now = this.ctx.currentTime;
      const dest = this.createPanner((xNorm - 0.5) * 1.6);

      // 1. Softened low-end thump 95 -> 38 Hz over 0.4s
      const osc = this.ctx.createOscillator();
      const thumpG = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.4);
      thumpG.gain.setValueAtTime(0.24 * distanceGain, now);
      thumpG.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(thumpG);
      thumpG.connect(dest);
      osc.start(now);
      osc.stop(now + 0.44);

      // 2. Soft low-pass rumble
      const rumbleDur = 1.0 + Math.random() * 0.6;
      const rumbleSrc = this.ctx.createBufferSource();
      rumbleSrc.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1100, now);
      lp.frequency.exponentialRampToValueAtTime(160, now + rumbleDur);
      const rGain = this.ctx.createGain();
      rGain.gain.setValueAtTime(0.18 * distanceGain, now);
      rGain.gain.exponentialRampToValueAtTime(0.001, now + rumbleDur);
      rumbleSrc.connect(lp);
      lp.connect(rGain);
      rGain.connect(dest);
      rumbleSrc.start(now);
      rumbleSrc.stop(now + rumbleDur + 0.05);

      // 3. Mild crisp high-pass crack
      const crackSrc = this.ctx.createBufferSource();
      crackSrc.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;
      const cGain = this.ctx.createGain();
      cGain.gain.setValueAtTime(0.2 * distanceGain, now);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      crackSrc.connect(hp);
      hp.connect(cGain);
      cGain.connect(dest);
      crackSrc.start(now);
      crackSrc.stop(now + 0.12);

      // 4. Delayed crackles for willows (and 35% of others)
      if (isWillow || Math.random() < 0.35) {
        const popCount = 26 + Math.floor(Math.random() * 31);
        const startOffset = isWillow ? 1.4 : 0.8;
        for (let i = 0; i < popCount; i++) {
          const offset = startOffset + Math.random() * 1.1;
          const dur = 0.012 + Math.random() * 0.02;
          const popSrc = this.ctx.createBufferSource();
          popSrc.buffer = this.noiseBuffer;
          popSrc.playbackRate.value = 0.9 + Math.random() * 0.4;
          const popHp = this.ctx.createBiquadFilter();
          popHp.type = 'highpass';
          popHp.frequency.value = 2600 + Math.random() * 1600;
          const pGain = this.ctx.createGain();
          pGain.gain.setValueAtTime(0.14 * distanceGain, now + offset);
          pGain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
          popSrc.connect(popHp);
          popHp.connect(pGain);
          pGain.connect(dest);
          popSrc.start(now + offset, Math.random() * 0.5);
          popSrc.stop(now + offset + dur + 0.01);
        }
      }
    }, distanceDelayMs);

    this.timers.add(tId);
  }

  dispose() {
    this.enabled = false;
    this.clearTimers();
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
  }
}

export const firecrackerAudio = new FirecrackerAudioEngine();
