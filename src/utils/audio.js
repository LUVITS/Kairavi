/**
 * Web Audio API + Local Asset Sound Engine
 * - Unlocks safely on first user gesture (required by iOS Safari).
 * - Preloads decoded AudioBuffers for pop.mp3 and magic.mp3 when available,
 *   with zero-dependency Web Audio synthesis fallback for every sound effect.
 * - Routes background music through a GainNode where supported so volume
 *   control works smoothly on iOS Safari as well as desktop browsers.
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.musicElement = null;
    this.musicSourceConnected = false;
    this.buffers = new Map();
    this.lastPlayedAt = new Map();
    this.volume = 0.45;
    this.muted = false;
    this.musicPlaying = false;
    this.musicDesired = false;
    this.musicUrl = '/assets/audio/background-music.mp3';
    this.popUrl = '/assets/audio/pop.mp3';
    this.magicUrl = '/assets/audio/magic.mp3';
    this.assetsLoaded = false;
  }

  configure({ trackPath, popSoundPath, magicSoundPath, defaultVolume }) {
    if (trackPath) this.musicUrl = trackPath;
    if (popSoundPath) this.popUrl = popSoundPath;
    if (magicSoundPath) this.magicUrl = magicSoundPath;
    if (typeof defaultVolume === 'number') {
      this.volume = Math.max(0, Math.min(1, defaultVolume));
    }
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  async unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Ignore until next user gesture
      }
    }
    if (!this.assetsLoaded) {
      this.assetsLoaded = true;
      this.preloadBuffer('pop', this.popUrl);
      this.preloadBuffer('magic', this.magicUrl);
    }
    return true;
  }

  async preloadBuffer(key, url) {
    if (!this.ctx || !url) return;
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      const arr = await res.arrayBuffer();
      const decoded = await this.ctx.decodeAudioData(arr);
      this.buffers.set(key, decoded);
    } catch {
      // Fallback synthesis will handle SFX cleanly
    }
  }

  applyVolumes() {
    const effective = this.muted ? 0 : this.volume;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.03);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(0.85, this.ctx.currentTime, 0.03);
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(0.75, this.ctx.currentTime, 0.03);
    }
    if (this.musicElement) {
      this.musicElement.muted = this.muted;
      if (!this.musicSourceConnected) {
        try {
          this.musicElement.volume = Math.max(0, Math.min(1, effective));
        } catch {
          // iOS Safari treats volume as read-only on HTMLAudioElement
        }
      }
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.volume > 0 && this.muted) {
      this.muted = false;
    }
    this.applyVolumes();
  }

  setMuted(isMuted) {
    this.muted = Boolean(isMuted);
    this.applyVolumes();
  }

  canTrigger(key, cooldownMs = 60) {
    const now = performance.now();
    const last = this.lastPlayedAt.get(key) || 0;
    if (now - last < cooldownMs) return false;
    this.lastPlayedAt.set(key, now);
    return true;
  }

  async startMusic() {
    await this.unlock();
    this.musicDesired = true;
    if (!this.musicElement) {
      const audio = new Audio(this.musicUrl);
      audio.loop = true;
      audio.preload = 'auto';
      audio.playsInline = true;
      audio.crossOrigin = 'anonymous';
      this.musicElement = audio;

      if (this.ctx && this.musicGain && !this.musicSourceConnected) {
        try {
          const src = this.ctx.createMediaElementSource(audio);
          src.connect(this.musicGain);
          this.musicSourceConnected = true;
        } catch {
          this.musicSourceConnected = false;
        }
      }
      this.applyVolumes();
    }

    try {
      await this.musicElement.play();
      this.musicPlaying = true;
      return true;
    } catch {
      this.musicPlaying = false;
      return false;
    }
  }

  pauseMusic(keepDesired = false) {
    if (!keepDesired) {
      this.musicDesired = false;
    }
    if (this.musicElement && !this.musicElement.paused) {
      this.musicElement.pause();
    }
    this.musicPlaying = false;
  }

  async resumeMusicIfDesired() {
    if (this.musicDesired && !this.muted) {
      await this.startMusic();
    }
  }

  playBuffer(key, { rateJitter = 0.08, gainVal = 0.7 } = {}) {
    const buffer = this.buffers.get(key);
    if (!buffer || !this.ctx || !this.sfxGain) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = 1 + (Math.random() * 2 - 1) * rateJitter;
    const g = this.ctx.createGain();
    g.gain.value = gainVal;
    src.connect(g);
    g.connect(this.sfxGain);
    src.start();
    return true;
  }

  playPop(pitchBias = 1) {
    if (this.muted || !this.canTrigger('pop', 70)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.playBuffer('pop', { rateJitter: 0.14, gainVal: 0.72 })) {
      return;
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380 * pitchBias, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.11);

    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playMagic(useBuffer = true) {
    if (this.muted || !this.canTrigger('magic', 180)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (useBuffer && this.playBuffer('magic', { rateJitter: 0.05, gainVal: 0.45 })) {
      return;
    }

    const notes = [659.25, 783.99, 987.77, 1318.5];
    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.065;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  playSparkleTick() {
    if (this.muted || !this.canTrigger('sparkle', 130)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const freqs = [1174.66, 1318.51, 1567.98, 1760.0];
    const freq = freqs[Math.floor(Math.random() * freqs.length)];
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.25);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playEnvelope() {
    if (this.muted || !this.canTrigger('envelope', 220)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Soft filtered paper whisper + warm chime
    const len = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);

    this.playMagic(false);
  }

  playGiftOpen() {
    if (this.muted || !this.canTrigger('gift', 350)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    const now = ctx.currentTime;
    chord.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.05;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 1.1);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 1.15);
    });
  }

  playCandleBlow() {
    if (this.muted || !this.canTrigger('blow', 350)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.55);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.55);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);

    setTimeout(() => this.playCelebration(), 220);
  }

  playFirework() {
    if (this.muted || !this.canTrigger('firework', 180)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Soft distant boom + sparkle crackle
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.35);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);

    const len = Math.floor(ctx.sampleRate * 0.42);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() > 0.72 ? (Math.random() * 2 - 1) : 0) * Math.exp(-i / (len * 0.35));
    }
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    nSrc.connect(hp);
    hp.connect(nGain);
    nGain.connect(this.sfxGain);
    nSrc.start(now);
  }

  playCelebration() {
    if (this.muted || !this.canTrigger('celebration', 450)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
    const now = ctx.currentTime;
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.07;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 1.25);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 1.3);
    });
  }

  dispose() {
    this.pauseMusic();
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
  }
}

export const soundEngine = new SoundEngine();
