import { EVENTS } from '../../core/EventBus.js';
import { GAME_STATES } from './Sector7GEngine.js';

const PARTICLE_COUNT = 260;

export class ReactorView {
  #eventBus;
  #canvas;
  #ctx;
  #resizeObserver = null;
  #width = 540;
  #height = 916;
  #centerX = 270;
  #centerY = 351;
  #baseRadius = 90;

  #rafId = null;
  #lastFrameTime = 0;
  #elapsed = 0;
  #isDestroyed = false;

  #temperature = 45;
  #targetMeltdown = 0;
  #meltdownBlend = 0;
  #isPlaying = false;
  #isDefeat = false;
  #isVictory = false;
  #isDimmed = false;

  #timerRatio = 1;
  #displayTimerRatio = 1;
  #particles = [];
  #shockwaves = [];

  constructor({ eventBus, canvas }) {
    this.#eventBus = eventBus;
    this.#canvas = canvas;
    this.#ctx = canvas.getContext('2d');
    this.#bindEvents();
    this.#setupResize();
    this.#initParticles();
  }

  start() {
    if (this.#rafId || this.#isDestroyed) return;
    this.#lastFrameTime = performance.now();
    const loop = (now) => {
      if (this.#isDestroyed) return;
      const dt = Math.min(0.05, (now - this.#lastFrameTime) / 1000);
      this.#lastFrameTime = now;
      this.#update(dt);
      this.#render();
      this.#rafId = requestAnimationFrame(loop);
    };
    this.#rafId = requestAnimationFrame(loop);
  }

  destroy() {
    this.#isDestroyed = true;
    if (this.#rafId) {
      cancelAnimationFrame(this.#rafId);
      this.#rafId = null;
    }
    if (this.#resizeObserver) {
      this.#resizeObserver.disconnect();
      this.#resizeObserver = null;
    }
    this.#particles = [];
    this.#shockwaves = [];
  }

  #bindEvents() {
    const bus = this.#eventBus;
    bus.subscribe(EVENTS.ON_TEMP_CHANGED, ({ temperature }) => {
      this.#temperature = temperature;
    });
    bus.subscribe(EVENTS.TRIGGER_MELTDOWN, () => {
      this.#targetMeltdown = 1;
      this.#spawnShockwave('#ff2a3c', 1.45);
    });
    bus.subscribe(EVENTS.EXIT_MELTDOWN, () => {
      this.#targetMeltdown = 0;
      this.#spawnShockwave('#00f5ff', 1.2);
    });
    bus.subscribe(EVENTS.ON_STATE_CHANGED, ({ state }) => this.#handleStateChange(state));
    bus.subscribe(EVENTS.ON_TIMER_TICK, ({ ratio }) => {
      this.#timerRatio = ratio;
    });
    bus.subscribe(EVENTS.ON_FAKEOUT_BEAT_DROP, () => {
      this.#isDimmed = false;
      this.#spawnShockwave('#00f5ff', 1.55);
      this.#spawnShockwave('#ff8800', 1.25);
    });
    bus.subscribe(EVENTS.ON_ANSWER_CORRECT, () => this.#spawnShockwave('#22ff66', 1.25));
    bus.subscribe(EVENTS.ON_ANSWER_WRONG, () => this.#spawnShockwave('#ff2a3c', 1.4));
    bus.subscribe(EVENTS.ON_ROUND_TIMEOUT, () => this.#spawnShockwave('#ff2a3c', 1.4));
  }

  #handleStateChange(state) {
    this.#isPlaying = state === GAME_STATES.PLAYING;
    this.#isDefeat = state === GAME_STATES.DEFEAT;
    this.#isVictory = state === GAME_STATES.VICTORY;
    this.#isDimmed = state === GAME_STATES.FAKEOUT;
    if (this.#isDefeat) {
      this.#targetMeltdown = 1;
      this.#spawnShockwave('#ff1e2e', 1.9);
    }
    if (this.#isVictory) {
      this.#targetMeltdown = 0;
      this.#spawnShockwave('#00f5ff', 1.45);
    }
  }

  #setupResize() {
    const resize = () => {
      const w = this.#canvas.clientWidth;
      const h = this.#canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.#canvas.width = Math.round(w * dpr);
      this.#canvas.height = Math.round(h * dpr);
      this.#ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.#width = w;
      this.#height = h;
      this.#centerX = w * 0.5;
      this.#centerY = h * 0.383;
      this.#baseRadius = w * 0.168;
    };
    resize();
    this.#resizeObserver = new ResizeObserver(resize);
    this.#resizeObserver.observe(this.#canvas);
  }

  #initParticles() {
    this.#particles = Array.from({ length: PARTICLE_COUNT }, () => this.#createParticle(true));
  }

  #createParticle(randomRadius = false) {
    const minR = this.#baseRadius * 0.35;
    const maxR = this.#baseRadius * 2.15;
    const radius = randomRadius
      ? minR + Math.random() * (maxR - minR)
      : maxR * (0.88 + Math.random() * 0.25);
    const angle = Math.random() * Math.PI * 2;
    return {
      angle,
      prevAngle: angle,
      radius,
      prevRadius: radius,
      speed: (0.55 + Math.random() * 1.55) * (Math.random() > 0.18 ? 1 : -1),
      size: 0.9 + Math.random() * 2.2,
      hueType: Math.random(),
      alpha: 0.36 + Math.random() * 0.64,
      wobbleOffset: Math.random() * Math.PI * 2
    };
  }

  #spawnShockwave(color, scale) {
    this.#shockwaves.push({
      radius: this.#baseRadius * 0.45,
      maxRadius: this.#baseRadius * 2.05 * scale,
      color,
      alpha: 0.94
    });
  }

  #update(dt) {
    this.#elapsed += dt;
    this.#meltdownBlend += (this.#targetMeltdown - this.#meltdownBlend) * Math.min(1, dt * 2.5);
    this.#displayTimerRatio += (this.#timerRatio - this.#displayTimerRatio) * Math.min(1, dt * 14);
    this.#updateParticles(dt);
    this.#updateShockwaves(dt);
  }

  #updateParticles(dt) {
    const heatFactor = 0.65 + (this.#temperature / 100) * 1.9;
    const speedBoost = this.#isDimmed ? 0.3 : this.#isPlaying ? 1.3 : 0.85;
    const suction = this.#meltdownBlend * (this.#isDefeat ? 185 : 112);

    for (let i = 0; i < this.#particles.length; i += 1) {
      const p = this.#particles[i];
      p.prevAngle = p.angle;
      p.prevRadius = p.radius;

      const orbitBoost = 1 + (this.#baseRadius / Math.max(20, p.radius)) * this.#meltdownBlend * 2.2;
      p.angle += p.speed * heatFactor * speedBoost * orbitBoost * dt;

      if (suction > 2) {
        p.radius -= suction * dt * (0.72 + (this.#baseRadius / Math.max(18, p.radius)) * 0.72);
        if (p.radius < this.#baseRadius * 0.34) {
          this.#particles[i] = this.#createParticle(false);
        }
      } else {
        const targetBand = this.#baseRadius * (0.45 + p.hueType * 1.4);
        p.radius += (targetBand - p.radius) * dt * 0.65;
      }
    }
  }

  #updateShockwaves(dt) {
    for (let i = this.#shockwaves.length - 1; i >= 0; i -= 1) {
      const wave = this.#shockwaves[i];
      wave.radius += (wave.maxRadius - wave.radius) * Math.min(1, dt * 5.2);
      wave.alpha -= dt * 1.5;
      if (wave.alpha <= 0.02) this.#shockwaves.splice(i, 1);
    }
  }

  #render() {
    const ctx = this.#ctx;
    ctx.clearRect(0, 0, this.#width, this.#height);

    ctx.save();
    if (this.#isDimmed) this.#drawDimmingVeil();
    if (this.#meltdownBlend < 0.96) this.#drawNormalPlasmaOverlay();
    if (this.#meltdownBlend > 0.03) this.#drawBlackHoleEclipse();
    this.#drawParticles();
    this.#drawElectricArcs();
    this.#drawShockwaves();
    ctx.restore();

    if (this.#isPlaying) this.#drawCountdownRing();
  }

  #drawDimmingVeil() {
    this.#ctx.fillStyle = 'rgba(2, 5, 10, 0.45)';
    this.#ctx.fillRect(0, 0, this.#width, this.#height);
  }

  #drawNormalPlasmaOverlay() {
    const ctx = this.#ctx;
    const alpha = Math.max(0, 1 - this.#meltdownBlend);
    const pulse = 1 + Math.sin(this.#elapsed * 4.8) * 0.06;
    const r = this.#baseRadius * 1.12 * pulse;

    ctx.save();
    ctx.globalAlpha = alpha * (this.#isVictory ? 0.85 : 0.62);
    ctx.globalCompositeOperation = 'lighter';

    const grad = ctx.createRadialGradient(
      this.#centerX, this.#centerY, r * 0.05,
      this.#centerX, this.#centerY, r
    );
    if (this.#isVictory) {
      grad.addColorStop(0, '#d8ffff');
      grad.addColorStop(0.42, 'rgba(0, 245, 255, 0.72)');
      grad.addColorStop(0.76, 'rgba(34, 255, 130, 0.35)');
      grad.addColorStop(1, 'rgba(0, 150, 255, 0)');
    } else {
      grad.addColorStop(0, 'rgba(255, 252, 225, 0.72)');
      grad.addColorStop(0.38, 'rgba(255, 150, 40, 0.48)');
      grad.addColorStop(0.75, 'rgba(0, 240, 255, 0.38)');
      grad.addColorStop(1, 'rgba(0, 200, 255, 0)');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(this.#centerX, this.#centerY, r, 0, Math.PI * 2);
    ctx.fill();
    this.#drawSwirlFlares(r);
    ctx.restore();
  }

  #drawSwirlFlares(r) {
    const ctx = this.#ctx;
    for (let i = 0; i < 4; i += 1) {
      const a = this.#elapsed * (1.2 + i * 0.35) * (i % 2 ? 1 : -1) + i * 1.5;
      const ox = Math.cos(a) * r * 0.24;
      const oy = Math.sin(a * 1.15) * r * 0.24;
      const g = ctx.createRadialGradient(
        this.#centerX + ox, this.#centerY + oy, 2,
        this.#centerX + ox, this.#centerY + oy, r * 0.5
      );
      g.addColorStop(0, i % 2 ? 'rgba(65, 250, 255, 0.38)' : 'rgba(255, 195, 95, 0.42)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(this.#centerX + ox, this.#centerY + oy, r * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  #drawBlackHoleEclipse() {
    const ctx = this.#ctx;
    const m = this.#meltdownBlend;
    const collapseScale = this.#isDefeat ? 1.48 : 0.92 + Math.max(0, (this.#temperature - 75) / 25) * 0.22;
    const horizonR = this.#baseRadius * 0.48 * collapseScale * m;

    ctx.save();
    ctx.globalAlpha = m;
    this.#drawEclipseDarkMask(horizonR);
    this.#drawRelativisticJets(horizonR);
    this.#drawAccretionVortex(horizonR);
    this.#drawEventHorizon(horizonR);
    ctx.restore();
  }

  #drawEclipseDarkMask(horizonR) {
    const ctx = this.#ctx;
    const maskR = this.#baseRadius * (this.#isDefeat ? 1.85 : 1.32);
    const mask = ctx.createRadialGradient(
      this.#centerX, this.#centerY, horizonR * 0.85,
      this.#centerX, this.#centerY, maskR
    );
    mask.addColorStop(0, 'rgba(3, 1, 3, 0.98)');
    mask.addColorStop(0.58, 'rgba(24, 4, 6, 0.88)');
    mask.addColorStop(0.84, 'rgba(42, 8, 8, 0.42)');
    mask.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = mask;
    ctx.beginPath();
    ctx.arc(this.#centerX, this.#centerY, maskR, 0, Math.PI * 2);
    ctx.fill();
  }

  #drawRelativisticJets(horizonR) {
    const ctx = this.#ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const jetH = this.#baseRadius * 2.45;
    this.#fillJet(horizonR * 0.86, jetH, 'rgba(255, 85, 22, 0.58)', 'rgba(255, 210, 110, 0.78)');
    this.#fillJet(horizonR * 0.28, jetH * 0.92, 'rgba(255, 215, 130, 0.72)', 'rgba(255, 255, 245, 0.96)');
    ctx.restore();
  }

  #fillJet(width, height, midColor, coreColor) {
    const ctx = this.#ctx;
    const grad = ctx.createLinearGradient(
      this.#centerX, this.#centerY - height,
      this.#centerX, this.#centerY + height
    );
    grad.addColorStop(0, 'rgba(255, 40, 12, 0)');
    grad.addColorStop(0.28, midColor);
    grad.addColorStop(0.5, coreColor);
    grad.addColorStop(0.72, midColor);
    grad.addColorStop(1, 'rgba(255, 40, 12, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(this.#centerX, this.#centerY, width, height, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  #drawAccretionVortex(horizonR) {
    const ctx = this.#ctx;
    ctx.save();
    ctx.translate(this.#centerX, this.#centerY);
    ctx.rotate(-0.2 + Math.sin(this.#elapsed * 2.3) * 0.045);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < 9; i += 1) {
      const rx = horizonR * (1.35 + i * 0.27);
      const ry = horizonR * (0.44 + i * 0.13);
      const start = this.#elapsed * (2.6 - i * 0.15) + i * 0.85;
      ctx.strokeStyle = i < 3
        ? 'rgba(255, 244, 185, 0.88)'
        : i < 6
          ? 'rgba(255, 115, 25, 0.68)'
          : 'rgba(105, 215, 255, 0.45)';
      ctx.lineWidth = Math.max(1.4, 5.2 - i * 0.46);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, i * 0.06, start, start + Math.PI * 1.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  #drawEventHorizon(horizonR) {
    const ctx = this.#ctx;
    const photon = ctx.createRadialGradient(
      this.#centerX, this.#centerY, horizonR * 0.92,
      this.#centerX, this.#centerY, horizonR * 1.78
    );
    photon.addColorStop(0, '#000000');
    photon.addColorStop(0.24, '#fff7cc');
    photon.addColorStop(0.44, '#ff6a00');
    photon.addColorStop(0.75, 'rgba(255, 45, 18, 0.5)');
    photon.addColorStop(1, 'rgba(255, 20, 20, 0)');

    ctx.fillStyle = photon;
    ctx.beginPath();
    ctx.arc(this.#centerX, this.#centerY, horizonR * 1.78, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#030103';
    ctx.beginPath();
    ctx.arc(this.#centerX, this.#centerY, horizonR, 0, Math.PI * 2);
    ctx.fill();
  }

  #drawParticles() {
    const ctx = this.#ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ySquash = 1 - this.#meltdownBlend * 0.22;

    for (let i = 0; i < this.#particles.length; i += 1) {
      const p = this.#particles[i];
      const wobble = Math.sin(this.#elapsed * 4.2 + p.wobbleOffset) * 3;
      const x = this.#centerX + Math.cos(p.angle) * (p.radius + wobble);
      const y = this.#centerY + Math.sin(p.angle) * (p.radius + wobble) * ySquash;
      const px = this.#centerX + Math.cos(p.prevAngle) * p.prevRadius;
      const py = this.#centerY + Math.sin(p.prevAngle) * p.prevRadius * ySquash;

      ctx.strokeStyle = this.#getParticleColor(p);
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  #getParticleColor(p) {
    if (this.#isVictory) {
      return p.hueType > 0.45
        ? `rgba(0, 245, 255, ${p.alpha})`
        : `rgba(34, 255, 120, ${p.alpha})`;
    }
    if (this.#meltdownBlend > 0.5) {
      if (p.hueType > 0.82) return `rgba(120, 225, 255, ${p.alpha * 0.85})`;
      return p.hueType > 0.3
        ? `rgba(255, 120, 35, ${p.alpha})`
        : `rgba(255, 240, 175, ${p.alpha})`;
    }
    return p.hueType > 0.45
      ? `rgba(55, 245, 255, ${p.alpha})`
      : `rgba(255, 180, 60, ${p.alpha})`;
  }

  #drawElectricArcs() {
    const ctx = this.#ctx;
    const arcCount = this.#meltdownBlend > 0.5 ? 9 : 7;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < arcCount; i += 1) {
      const startAngle = (i / arcCount) * Math.PI * 2 + this.#elapsed * (i % 2 ? 2.0 : -1.7);
      const isCyan = this.#isVictory || i % 2 === 0;
      ctx.strokeStyle = isCyan
        ? (this.#meltdownBlend > 0.5 ? 'rgba(110, 220, 255, 0.58)' : 'rgba(75, 250, 255, 0.84)')
        : 'rgba(255, 170, 65, 0.82)';
      ctx.lineWidth = i % 3 === 0 ? 1.9 : 1.2;
      this.#traceLightningBolt(startAngle, this.#baseRadius * 0.38, this.#baseRadius * 1.22);
    }
    ctx.restore();
  }

  #traceLightningBolt(baseAngle, innerR, outerR) {
    const ctx = this.#ctx;
    const segments = 7;
    let midX = this.#centerX;
    let midY = this.#centerY;

    ctx.beginPath();
    for (let s = 0; s <= segments; s += 1) {
      const t = s / segments;
      const r = innerR + (outerR - innerR) * t;
      const jitter = s === 0 || s === segments ? 0 : (Math.random() - 0.5) * 0.34;
      const x = this.#centerX + Math.cos(baseAngle + jitter) * r;
      const y = this.#centerY + Math.sin(baseAngle + jitter) * r;
      if (s === 3) { midX = x; midY = y; }
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(midX, midY);
    const forkAngle = baseAngle + (Math.random() > 0.5 ? 0.38 : -0.38);
    ctx.lineTo(
      midX + Math.cos(forkAngle) * this.#baseRadius * 0.28,
      midY + Math.sin(forkAngle) * this.#baseRadius * 0.28
    );
    ctx.stroke();
  }

  #drawShockwaves() {
    const ctx = this.#ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this.#shockwaves.forEach((wave) => {
      ctx.strokeStyle = wave.color;
      ctx.globalAlpha = Math.max(0, wave.alpha);
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(this.#centerX, this.#centerY, wave.radius, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  #drawCountdownRing() {
    const ctx = this.#ctx;
    const ratio = Math.max(0, Math.min(1, this.#displayTimerRatio));
    const minR = this.#baseRadius * 0.62;
    const maxR = this.#baseRadius * 1.92;
    const currentR = minR + (maxR - minR) * ratio;
    const color = this.#getCountdownColor(ratio);

    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = ratio < 0.25 ? 24 : 14;
    ctx.strokeStyle = color;
    ctx.lineWidth = ratio < 0.25 ? 4.2 : 3.2;

    ctx.beginPath();
    ctx.arc(this.#centerX, this.#centerY, currentR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([12, 8]);
    ctx.lineWidth = 1.8;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(this.#centerX, this.#centerY, currentR + 7, this.#elapsed, this.#elapsed + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  #getCountdownColor(ratio) {
    if (ratio > 0.5) return '#00f5ff';
    if (ratio > 0.25) return '#ffcf33';
    return '#ff2238';
  }
}
