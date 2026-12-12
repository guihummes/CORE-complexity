import { CORE_CODE_EVENTS } from './CoreCodeEngine.js';

export class EffectsView {
  #bus;
  #canvas;
  #ctx;
  #assetLoader;
  #resizeObserver = null;

  #width = 540;
  #height = 916;
  #rafId = null;
  #lastTime = 0;
  #elapsed = 0;
  #isDestroyed = false;

  #temperature = 20;
  #isCritical = false;
  #cables = [];
  #sparks = [];

  constructor({ bus, canvas, assetLoader }) {
    this.#bus = bus;
    this.#canvas = canvas;
    this.#ctx = canvas.getContext('2d');
    this.#assetLoader = assetLoader;
    this.#initCables();
    this.#bindEvents();
    this.#setupResize();
  }

  start() {
    if (this.#rafId || this.#isDestroyed) return;
    this.#lastTime = performance.now();
    const loop = (now) => {
      if (this.#isDestroyed) return;
      const dt = Math.min(0.05, (now - this.#lastTime) / 1000);
      this.#lastTime = now;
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
    this.#sparks = [];
  }

  #bindEvents() {
    this.#bus.subscribe(CORE_CODE_EVENTS.ON_TEMP_CHANGED, ({ temperature, isCritical }) => {
      this.#temperature = temperature;
      this.#isCritical = isCritical;
    });
    this.#bus.subscribe(CORE_CODE_EVENTS.ON_PATCH_CORRECT, () => {
      this.#spawnBurst('#22ff88', 28, -220);
    });
    this.#bus.subscribe(CORE_CODE_EVENTS.ON_PATCH_WRONG, () => {
      this.#spawnBurst('#ff5522', 52, -160);
    });
    this.#bus.subscribe(CORE_CODE_EVENTS.ON_PHASE_TIMEOUT, () => {
      this.#spawnBurst('#ff2238', 48, -150);
    });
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
    };
    resize();
    this.#resizeObserver = new ResizeObserver(resize);
    this.#resizeObserver.observe(this.#canvas);
  }

  #initCables() {
    const xs = [0.035, 0.065, 0.095, 0.905, 0.935, 0.965];
    this.#cables = xs.map((xRatio, idx) => ({
      xRatio,
      phase: idx * 0.23,
      speed: 0.25 + (idx % 3) * 0.14,
      dir: idx % 2 === 0 ? 1 : -1
    }));
  }

  #spawnBurst(color, count, upwardBias) {
    const ox = this.#width * (0.25 + Math.random() * 0.5);
    const oy = this.#height * 0.34;
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 240;
      this.#sparks.push({
        x: ox + (Math.random() - 0.5) * 140,
        y: oy + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + upwardBias * 0.4,
        life: 0.55 + Math.random() * 0.55,
        maxLife: 1.1,
        size: 1.6 + Math.random() * 2.4,
        color
      });
    }
  }

  #update(dt) {
    this.#elapsed += dt;
    if (this.#isCritical && Math.random() < dt * 7) {
      this.#spawnBurst('#ff4422', 4, -80);
    }
    for (let i = this.#sparks.length - 1; i >= 0; i -= 1) {
      const s = this.#sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 420 * dt;
      s.vx *= 0.985;
      s.life -= dt;
      if (s.life <= 0) this.#sparks.splice(i, 1);
    }
  }

  #render() {
    const ctx = this.#ctx;
    ctx.clearRect(0, 0, this.#width, this.#height);
    this.#drawBackground();
    this.#drawServerRacks();
    this.#drawFiberCables();
    this.#drawSparks();
  }

  #drawBackground() {
    const ctx = this.#ctx;
    const customBg = this.#isCritical
      ? (this.#assetLoader.getImage('backgroundCritical') || this.#assetLoader.getImage('background'))
      : this.#assetLoader.getImage('background');

    if (customBg) {
      ctx.drawImage(customBg, 0, 0, this.#width, this.#height);
      return;
    }

    const grad = ctx.createLinearGradient(0, 0, 0, this.#height);
    if (this.#isCritical) {
      grad.addColorStop(0, '#1e080c');
      grad.addColorStop(0.5, '#120608');
      grad.addColorStop(1, '#1c090b');
    } else {
      grad.addColorStop(0, '#0a121c');
      grad.addColorStop(0.5, '#070c14');
      grad.addColorStop(1, '#0d141d');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.#width, this.#height);
  }

  #drawServerRacks() {
    const ctx = this.#ctx;
    const rackW = this.#width * 0.11;
    ctx.fillStyle = 'rgba(18, 26, 36, 0.72)';
    ctx.fillRect(0, 0, rackW, this.#height);
    ctx.fillRect(this.#width - rackW, 0, rackW, this.#height);

    const rows = 16;
    const stepY = this.#height / rows;
    for (let r = 0; r < rows; r += 1) {
      const y = r * stepY + 14;
      const blink = Math.sin(this.#elapsed * (this.#isCritical ? 12 : 3.2) + r * 1.7) > 0.15;
      const color = this.#isCritical
        ? (blink ? '#ff2a3c' : '#551018')
        : (blink ? (r % 3 === 0 ? '#ffbe0b' : '#00f0ff') : '#163042');
      ctx.fillStyle = color;
      ctx.fillRect(8, y, 7, 3);
      ctx.fillRect(this.#width - 15, y, 7, 3);
    }
  }

  #drawFiberCables() {
    const ctx = this.#ctx;
    const speedBoost = 1 + (this.#temperature / 100) * 2.2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    this.#cables.forEach((c) => {
      const x = c.xRatio * this.#width;
      ctx.strokeStyle = this.#isCritical ? 'rgba(255, 50, 40, 0.22)' : 'rgba(0, 215, 255, 0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.#height);
      ctx.stroke();

      const progress = ((this.#elapsed * c.speed * speedBoost + c.phase) % 1 + 1) % 1;
      const py = c.dir > 0 ? progress * this.#height : (1 - progress) * this.#height;
      const grad = ctx.createLinearGradient(x, py - 24, x, py + 24);
      const pulseColor = this.#isCritical ? 'rgba(255, 70, 40, 0.95)' : 'rgba(0, 245, 255, 0.92)';
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(0.5, pulseColor);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, py - 24);
      ctx.lineTo(x, py + 24);
      ctx.stroke();
    });
    ctx.restore();
  }

  #drawSparks() {
    const ctx = this.#ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this.#sparks.forEach((s) => {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
}
