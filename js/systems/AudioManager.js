import { EVENTS } from '../core/EventBus.js';

export class AudioManager {
  #tracksConfig;
  #ctx = null;
  #masterGain = null;
  #noiseBuffer = null;
  #distortionCurve = null;

  #normalAudio = null;
  #meltdownAudio = null;
  #activeMode = null;
  #fadeRafId = null;
  #duckTimeoutId = null;
  #isDucked = false;

  #isMuted = false;
  #isUnlocked = false;
  #isMusicActive = false;
  #lastTypeBeepTime = 0;
  #lastHoverTime = 0;
  #lastUrgencyTickTime = 0;
  #muteListeners = new Set();

  constructor({ tracks }) {
    this.#tracksConfig = tracks;
    this.#initMusicTracks();
  }

  #initMusicTracks() {
    this.#normalAudio = this.#createLoopAudio(this.#tracksConfig.normal);
    this.#meltdownAudio = this.#createLoopAudio(this.#tracksConfig.meltdown);
  }

  #createLoopAudio(path) {
    const audio = new Audio(encodeURI(path));
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;
    return audio;
  }

  attachSceneBus(bus) {
    const unsubs = [
      bus.subscribe(EVENTS.ACTION_UI_HOVER, () => this.playUiHover()),
      bus.subscribe(EVENTS.ACTION_UI_CLICK, () => this.playUiClick()),
      bus.subscribe(EVENTS.ACTION_SELECT_DIFFICULTY, () => this.#playBootConfirmSfx()),
      bus.subscribe(EVENTS.ACTION_ADVANCE_INTRO, () => this.#playIntroAdvanceSfx()),
      bus.subscribe(EVENTS.ON_TYPING_CHAR, () => this.#playTypingBeep()),
      bus.subscribe(EVENTS.ON_FAKEOUT_STARTED, () => this.#handleFakeoutStarted()),
      bus.subscribe(EVENTS.ON_FAKEOUT_BEAT_DROP, () => this.#handleBeatDrop()),
      bus.subscribe(EVENTS.ON_CHALLENGE_LOADED, () => this.#playChallengeLockSfx()),
      bus.subscribe(EVENTS.ON_TIMER_TICK, ({ ratio }) => this.#handleTimerUrgency(ratio)),
      bus.subscribe(EVENTS.ON_ANSWER_CORRECT, ({ streak }) => this.#playCorrectSfx(streak)),
      bus.subscribe(EVENTS.ON_ANSWER_WRONG, () => this.#playErrorSfx()),
      bus.subscribe(EVENTS.ON_ROUND_TIMEOUT, () => this.#playTimeoutSfx()),
      bus.subscribe(EVENTS.TRIGGER_MELTDOWN, () => this.#handleMeltdownEnter()),
      bus.subscribe(EVENTS.EXIT_MELTDOWN, () => this.#handleMeltdownExit()),
      bus.subscribe(EVENTS.ON_VICTORY, () => this.#playVictorySequence()),
      bus.subscribe(EVENTS.ON_DEFEAT, () => this.#playDefeatSequence()),
      bus.subscribe(EVENTS.ACTION_OPEN_DIFFICULTY, () => this.stopMusic())
    ];
    return () => unsubs.forEach((unsub) => unsub());
  }

  subscribeMute(handler) {
    this.#muteListeners.add(handler);
    return () => this.#muteListeners.delete(handler);
  }

  isMuted() {
    return this.#isMuted;
  }

  unlock() {
    if (this.#isUnlocked) {
      this.#ensureContext();
      return;
    }
    this.#isUnlocked = true;
    this.#ensureContext();
    this.#normalAudio.load();
    this.#meltdownAudio.load();
  }

  toggleMute() {
    this.unlock();
    this.#isMuted = !this.#isMuted;
    this.#normalAudio.muted = this.#isMuted;
    this.#meltdownAudio.muted = this.#isMuted;

    if (this.#masterGain && this.#ctx) {
      const target = this.#isMuted ? 0 : this.#tracksConfig.sfxMasterVolume;
      this.#masterGain.gain.setTargetAtTime(target, this.#ctx.currentTime, 0.015);
    }
    if (!this.#isMuted) {
      this.playUiClick();
    }
    this.#muteListeners.forEach((handler) => handler(this.#isMuted));
  }

  stopMusic() {
    cancelAnimationFrame(this.#fadeRafId);
    clearTimeout(this.#duckTimeoutId);
    this.#fadeRafId = null;
    this.#isDucked = false;
    this.#isMusicActive = false;
    this.#activeMode = null;

    [this.#normalAudio, this.#meltdownAudio].forEach((audio) => {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = 0;
    });
  }

  playUiHover() {
    if (!this.#isUnlocked || this.#isMuted) return;
    const ctx = this.#ensureContext();
    if (!ctx) return;
    const now = performance.now();
    if (now - this.#lastHoverTime < 55) return;
    this.#lastHoverTime = now;

    const t = ctx.currentTime;
    this.#playTone({ freq: 1450, endFreq: 2150, start: t, duration: 0.045, type: 'sine', volume: 0.16 });
    this.#playTone({ freq: 2900, start: t, duration: 0.025, type: 'triangle', volume: 0.09 });
  }

  playUiClick() {
    const ctx = this.#ensureContext();
    if (!ctx || this.#isMuted) return;
    const t = ctx.currentTime;
    this.#playTone({ freq: 620, endFreq: 1180, start: t, duration: 0.065, type: 'triangle', volume: 0.3 });
    this.#playTone({ freq: 1850, endFreq: 1420, start: t + 0.02, duration: 0.05, type: 'sine', volume: 0.22 });
    this.#playFilteredNoise({ start: t, duration: 0.03, freq: 3800, volume: 0.14 });
  }

  createFacade() {
    return Object.freeze({
      unlock: () => this.unlock(),
      isMuted: () => this.isMuted(),
      toggleMute: () => this.toggleMute(),
      playUiHover: () => this.playUiHover(),
      playUiClick: () => this.playUiClick(),
      stopMusic: () => this.stopMusic()
    });
  }

  #ensureContext() {
    if (!this.#ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.#ctx = new AudioCtx();
      this.#setupMasterChain();
      this.#noiseBuffer = this.#createNoiseBuffer();
      this.#distortionCurve = this.#createDistortionCurve(160);
    }
    if (this.#ctx.state === 'suspended') {
      this.#ctx.resume();
    }
    return this.#ctx;
  }

  #setupMasterChain() {
    const compressor = this.#ctx.createDynamicsCompressor();
    compressor.threshold.value = -8;
    compressor.knee.value = 10;
    compressor.ratio.value = 8;

    this.#masterGain = this.#ctx.createGain();
    this.#masterGain.gain.value = this.#isMuted ? 0 : this.#tracksConfig.sfxMasterVolume;
    this.#masterGain.connect(compressor);
    compressor.connect(this.#ctx.destination);
  }

  #handleFakeoutStarted() {
    this.stopMusic();
    const ctx = this.#ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.#playTone({ freq: 640, endFreq: 960, start: t, duration: 0.14, type: 'triangle', volume: 0.34 });
    this.#playTone({ freq: 960, endFreq: 1280, start: t + 0.09, duration: 0.18, type: 'sine', volume: 0.32 });
  }

  #handleBeatDrop() {
    const ctx = this.#ensureContext();
    if (ctx) this.#playDropImpact(ctx.currentTime);
    this.stopMusic();
    this.#isMusicActive = true;
    this.#activeMode = 'normal';
    this.#normalAudio.currentTime = 0;
    this.#normalAudio.volume = this.#tracksConfig.musicVolume;
    this.#normalAudio.muted = this.#isMuted;
    this.#safePlay(this.#normalAudio);
  }

  #handleMeltdownEnter() {
    this.#switchMusicMode('meltdown');
    this.#duckMusic(550);
    const ctx = this.#ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.#playTone({ freq: 420, endFreq: 940, start: t, duration: 0.24, type: 'sawtooth', volume: 0.34, distort: true });
    this.#playTone({ freq: 420, endFreq: 940, start: t + 0.26, duration: 0.24, type: 'sawtooth', volume: 0.34, distort: true });
  }

  #handleMeltdownExit() {
    this.#switchMusicMode('normal');
    this.#duckMusic(420);
    const ctx = this.#ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.#playTone({ freq: 880, endFreq: 440, start: t, duration: 0.25, type: 'triangle', volume: 0.3 });
    this.#playTone({ freq: 660, endFreq: 1320, start: t + 0.14, duration: 0.26, type: 'sine', volume: 0.32 });
  }

  #switchMusicMode(nextMode) {
    if (!this.#isMusicActive || this.#activeMode === nextMode) return;
    this.#activeMode = nextMode;
    const incoming = nextMode === 'meltdown' ? this.#meltdownAudio : this.#normalAudio;
    const outgoing = nextMode === 'meltdown' ? this.#normalAudio : this.#meltdownAudio;
    this.#crossfadeTracks(outgoing, incoming);
  }

  #crossfadeTracks(outgoing, incoming) {
    cancelAnimationFrame(this.#fadeRafId);
    const targetVol = this.#isDucked ? this.#tracksConfig.duckVolume : this.#tracksConfig.musicVolume;
    const duration = this.#tracksConfig.crossfadeMs;
    const startVolOut = outgoing.volume;
    const startVolIn = incoming.volume;

    incoming.muted = this.#isMuted;
    if (incoming.paused) {
      incoming.currentTime = 0;
      this.#safePlay(incoming);
    }

    const startTime = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      outgoing.volume = Math.max(0, startVolOut * (1 - progress));
      incoming.volume = Math.min(targetVol, startVolIn + (targetVol - startVolIn) * progress);
      if (progress < 1) {
        this.#fadeRafId = requestAnimationFrame(step);
        return;
      }
      outgoing.pause();
      outgoing.volume = 0;
      this.#fadeRafId = null;
    };
    this.#fadeRafId = requestAnimationFrame(step);
  }

  #duckMusic(durationMs) {
    if (!this.#isMusicActive) return;
    clearTimeout(this.#duckTimeoutId);
    this.#isDucked = true;
    const active = this.#activeMode === 'meltdown' ? this.#meltdownAudio : this.#normalAudio;
    if (!active.paused) {
      active.volume = Math.min(active.volume, this.#tracksConfig.duckVolume);
    }
    this.#duckTimeoutId = setTimeout(() => {
      this.#isDucked = false;
      if (!this.#isMusicActive) return;
      const current = this.#activeMode === 'meltdown' ? this.#meltdownAudio : this.#normalAudio;
      if (!current.paused) current.volume = this.#tracksConfig.musicVolume;
    }, durationMs);
  }

  #safePlay(audio) {
    const promise = audio.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {});
    }
  }

  #playBootConfirmSfx() {
    const ctx = this.#ensureContext();
    if (!ctx || this.#isMuted) return;
    const t = ctx.currentTime;
    [330, 493.88, 659.25, 987.77].forEach((freq, i) => {
      this.#playTone({ freq, start: t + i * 0.045, duration: 0.2, type: 'triangle', volume: 0.28 });
    });
    this.#playTone({ freq: 110, endFreq: 55, start: t, duration: 0.24, type: 'sine', volume: 0.34 });
  }

  #playIntroAdvanceSfx() {
    const ctx = this.#ensureContext();
    if (!ctx || this.#isMuted) return;
    const t = ctx.currentTime;
    this.#playTone({ freq: 780, start: t, duration: 0.055, type: 'triangle', volume: 0.28 });
    this.#playTone({ freq: 1170, start: t + 0.045, duration: 0.075, type: 'sine', volume: 0.26 });
  }

  #playTypingBeep() {
    const ctx = this.#ensureContext();
    if (!ctx || this.#isMuted) return;
    const now = performance.now();
    if (now - this.#lastTypeBeepTime < 46) return;
    this.#lastTypeBeepTime = now;

    const t = ctx.currentTime;
    const base = 1080 + Math.random() * 420;
    this.#playTone({ freq: base, endFreq: base * 1.12, start: t, duration: 0.028, type: 'square', volume: 0.11 });
  }

  #playChallengeLockSfx() {
    const ctx = this.#ensureContext();
    if (!ctx || this.#isMuted) return;
    const t = ctx.currentTime;
    this.#playTone({ freq: 980, endFreq: 1620, start: t, duration: 0.065, type: 'triangle', volume: 0.24 });
    this.#playTone({ freq: 1960, start: t + 0.05, duration: 0.06, type: 'sine', volume: 0.22 });
  }

  #handleTimerUrgency(ratio) {
    if (ratio > 0.28 || ratio <= 0.01 || this.#isMuted) return;
    const now = performance.now();
    const interval = ratio < 0.14 ? 220 : 340;
    if (now - this.#lastUrgencyTickTime < interval) return;
    this.#lastUrgencyTickTime = now;

    const ctx = this.#ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const pitch = 920 + (0.28 - ratio) * 1800;
    this.#playTone({ freq: pitch, endFreq: pitch * 0.88, start: t, duration: 0.07, type: 'square', volume: 0.22 });
  }

  #playDropImpact(time) {
    this.#playTone({ freq: 185, endFreq: 28, start: time, duration: 0.58, type: 'sawtooth', volume: 0.55, distort: true });
    this.#playFilteredNoise({ start: time, duration: 0.35, freq: 1600, endFreq: 220, volume: 0.36 });
  }

  #playCorrectSfx(streak = 1) {
    const ctx = this.#ensureContext();
    if (!ctx) return;
    this.#duckMusic(460);
    const t = ctx.currentTime;
    const shift = 1 + Math.min(streak - 1, 6) * 0.045;

    this.#playTone({ freq: 135, endFreq: 68, start: t, duration: 0.16, type: 'sine', volume: 0.36 });
    [587.33, 880, 1174.66, 1760, 2349.32].forEach((freq, idx) => {
      this.#playTone({
        freq: freq * shift,
        start: t + idx * 0.042,
        duration: idx >= 3 ? 0.32 : 0.24,
        type: idx % 2 === 0 ? 'triangle' : 'sine',
        volume: idx === 4 ? 0.24 : 0.38
      });
    });
    this.#playFilteredNoise({ start: t + 0.04, duration: 0.3, freq: 4400, endFreq: 900, volume: 0.32 });
  }

  #playErrorSfx() {
    const ctx = this.#ensureContext();
    if (!ctx) return;
    this.#duckMusic(560);
    const t = ctx.currentTime;

    this.#playTone({ freq: 190, endFreq: 72, start: t, duration: 0.42, type: 'sawtooth', volume: 0.5, distort: true });
    this.#playTone({ freq: 134, endFreq: 58, start: t + 0.03, duration: 0.42, type: 'square', volume: 0.42, distort: true });
    this.#playTone({ freq: 860, endFreq: 520, start: t, duration: 0.12, type: 'square', volume: 0.32 });
    this.#playTone({ freq: 520, endFreq: 310, start: t + 0.13, duration: 0.18, type: 'square', volume: 0.34 });
    this.#playFilteredNoise({ start: t, duration: 0.28, freq: 2600, endFreq: 420, volume: 0.36 });
  }

  #playTimeoutSfx() {
    const ctx = this.#ensureContext();
    if (!ctx) return;
    this.#duckMusic(580);
    const t = ctx.currentTime;

    [980, 700, 440].forEach((freq, i) => {
      this.#playTone({ freq, start: t + i * 0.095, duration: 0.11, type: 'square', volume: 0.38 });
    });
    this.#playTone({ freq: 155, endFreq: 64, start: t, duration: 0.44, type: 'sawtooth', volume: 0.48, distort: true });
  }

  #playVictorySequence() {
    this.stopMusic();
    const ctx = this.#ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 1046.5];

    chord.forEach((freq, idx) => {
      this.#playTone({
        freq,
        start: now + idx * 0.075,
        duration: 2.3,
        type: idx < 4 ? 'triangle' : 'sine',
        volume: 0.24
      });
    });
  }

  #playDefeatSequence() {
    this.stopMusic();
    const ctx = this.#ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.#playTone({ freq: 240, endFreq: 24, start: now, duration: 2.2, type: 'sawtooth', volume: 0.56, distort: true });
    this.#playTone({ freq: 620, endFreq: 95, start: now, duration: 1.4, type: 'square', volume: 0.3, distort: true });
    this.#playFilteredNoise({ start: now, duration: 2.0, freq: 1800, endFreq: 85, volume: 0.55 });
  }

  #playTone({ freq, endFreq = null, start, duration, type, volume, distort = false }) {
    const ctx = this.#ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);

    this.#routeToMaster(osc, gain, distort);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  #playFilteredNoise({ start, duration, freq, endFreq = null, volume }) {
    const ctx = this.#ctx;
    const noise = ctx.createBufferSource();
    noise.buffer = this.#noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, start);
    if (endFreq !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.#masterGain);
    noise.start(start);
    noise.stop(start + duration + 0.02);
  }

  #routeToMaster(source, gain, distort) {
    if (!distort) {
      source.connect(gain);
      gain.connect(this.#masterGain);
      return;
    }
    const shaper = this.#ctx.createWaveShaper();
    shaper.curve = this.#distortionCurve;
    shaper.oversample = '2x';
    source.connect(shaper);
    shaper.connect(gain);
    gain.connect(this.#masterGain);
  }

  #createNoiseBuffer() {
    const length = this.#ctx.sampleRate * 2;
    const buffer = this.#ctx.createBuffer(1, length, this.#ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  #createDistortionCurve(amount) {
    const samples = 44100;
    const curve = new Float32Array(samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i += 1) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }
}
