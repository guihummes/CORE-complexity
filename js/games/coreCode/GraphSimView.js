import { CORE_CODE_EVENTS } from './CoreCodeEngine.js';

export class GraphSimView {
  #bus;
  #canvas;
  #ctx;
  #assetLoader;
  #resizeObserver = null;

  #width = 480;
  #height = 200;
  #rafId = null;
  #lastTime = 0;
  #elapsed = 0;
  #isDestroyed = false;

  #algorithm = null;
  #mode = 'idle';
  #bugType = null;
  #modeElapsed = 0;
  #isCritical = false;

  constructor({ bus, canvas, assetLoader }) {
    this.#bus = bus;
    this.#canvas = canvas;
    this.#ctx = canvas.getContext('2d');
    this.#assetLoader = assetLoader;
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
      this.#elapsed += dt;
      this.#modeElapsed += dt;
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
  }

  #bindEvents() {
    this.#bus.subscribe(CORE_CODE_EVENTS.ON_PHASE_LOADED, ({ algorithm }) => {
      this.#algorithm = algorithm;
      this.#mode = 'idle';
      this.#bugType = null;
      this.#modeElapsed = 0;
    });
    this.#bus.subscribe(CORE_CODE_EVENTS.ON_PATCH_CORRECT, ({ algorithm }) => {
      this.#algorithm = algorithm;
      this.#mode = 'success';
      this.#bugType = null;
      this.#modeElapsed = 0;
    });
    this.#bus.subscribe(CORE_CODE_EVENTS.ON_PATCH_WRONG, ({ algorithm, bugType }) => {
      this.#algorithm = algorithm;
      this.#mode = 'bug';
      this.#bugType = bugType;
      this.#modeElapsed = 0;
    });
    this.#bus.subscribe(CORE_CODE_EVENTS.ON_PHASE_TIMEOUT, ({ algorithm, bugType }) => {
      this.#algorithm = algorithm;
      this.#mode = 'bug';
      this.#bugType = bugType || 'infinite_loop';
      this.#modeElapsed = 0;
    });
    this.#bus.subscribe(CORE_CODE_EVENTS.ON_CRITICAL_CHANGED, ({ isCritical }) => {
      this.#isCritical = isCritical;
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

  #render() {
    const ctx = this.#ctx;
    ctx.clearRect(0, 0, this.#width, this.#height);
    this.#drawGridBackdrop();
    if (!this.#algorithm) return;

    const nodeMap = this.#computeNodePositions();
    this.#drawEdges(nodeMap);
    this.#drawSimulationOverlay(nodeMap);
    this.#drawNodes(nodeMap);
  }

  #drawGridBackdrop() {
    const ctx = this.#ctx;
    ctx.fillStyle = this.#mode === 'bug'
      ? 'rgba(34, 6, 10, 0.92)'
      : this.#mode === 'success'
        ? 'rgba(5, 24, 18, 0.92)'
        : 'rgba(6, 12, 20, 0.9)';
    ctx.fillRect(0, 0, this.#width, this.#height);

    ctx.strokeStyle = this.#isCritical ? 'rgba(255, 65, 65, 0.1)' : 'rgba(0, 235, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 24; x < this.#width; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.#height);
      ctx.stroke();
    }
    for (let y = 20; y < this.#height; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.#width, y);
      ctx.stroke();
    }
  }

  #computeNodePositions() {
    const map = new Map();
    this.#algorithm.nodes.forEach((n) => {
      map.set(n.id, { id: n.id, x: n.x * this.#width, y: n.y * this.#height });
    });
    return map;
  }

  #drawEdges(nodeMap) {
    const ctx = this.#ctx;
    const activeEdgeCount = this.#mode === 'success'
      ? Math.floor(this.#modeElapsed * 4.5)
      : 0;

    this.#algorithm.edges.forEach((edge) => {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) return;

      const isSol = this.#isSolutionEdge(edge, activeEdgeCount);
      const isBug = this.#isBugEdge(edge);

      ctx.save();
      ctx.strokeStyle = isBug
        ? '#ff2a3c'
        : isSol
          ? '#22ff88'
          : 'rgba(110, 195, 225, 0.36)';
      ctx.lineWidth = isBug || isSol ? 3.2 : 1.8;
      if (isBug || isSol) {
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 10;
      }

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      if (this.#algorithm.directed) this.#drawArrowHead(a, b, ctx.strokeStyle);
      if (edge.weight !== null) this.#drawEdgeWeight(a, b, edge.weight, isBug);
      ctx.restore();
    });
  }

  #drawArrowHead(a, b, color) {
    const ctx = this.#ctx;
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const tipX = b.x - Math.cos(angle) * 20;
    const tipY = b.y - Math.sin(angle) * 20;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - Math.cos(angle - 0.45) * 9, tipY - Math.sin(angle - 0.45) * 9);
    ctx.lineTo(tipX - Math.cos(angle + 0.45) * 9, tipY - Math.sin(angle + 0.45) * 9);
    ctx.closePath();
    ctx.fill();
  }

  #drawEdgeWeight(a, b, weight, isBug) {
    const ctx = this.#ctx;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    ctx.fillStyle = '#070c14';
    ctx.beginPath();
    ctx.arc(mx, my, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isBug ? '#ff6b75' : '#ffd166';
    ctx.font = '700 11px "Share Tech Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(weight), mx, my);
  }

  #drawSimulationOverlay(nodeMap) {
    if (this.#mode === 'idle') {
      this.#drawIdlePacket(nodeMap);
      return;
    }
    if (this.#mode === 'bug') {
      this.#drawBugPacket(nodeMap);
    }
  }

  #drawIdlePacket(nodeMap) {
    const edges = this.#algorithm.edges;
    if (!edges.length) return;
    const idx = Math.floor(this.#elapsed * 1.4) % edges.length;
    const t = (this.#elapsed * 1.4) % 1;
    const a = nodeMap.get(edges[idx].from);
    const b = nodeMap.get(edges[idx].to);
    this.#drawPulseDot(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, '#00f0ff', 4.5);
  }

  #drawBugPacket(nodeMap) {
    const loopNodes = this.#bugType === 'wrong_order'
      ? ['F', 'C', 'A', 'E', 'B']
      : ['A', 'B', 'C', 'A'];
    const speed = this.#bugType === 'deadlock' ? 0.4 : 4.2;
    const idx = Math.floor(this.#modeElapsed * speed) % (loopNodes.length - 1);
    const t = (this.#modeElapsed * speed) % 1;
    const a = nodeMap.get(loopNodes[idx]);
    const b = nodeMap.get(loopNodes[idx + 1]);
    if (!a || !b) return;
    const jitter = (Math.random() - 0.5) * 4;
    this.#drawPulseDot(a.x + (b.x - a.x) * t + jitter, a.y + (b.y - a.y) * t + jitter, '#ff2238', 6.5);
  }

  #drawPulseDot(x, y, color, radius) {
    const ctx = this.#ctx;
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  #drawNodes(nodeMap) {
    const ctx = this.#ctx;
    const sprite = this.#assetLoader ? this.#assetLoader.getImage('nodeSprite') : null;
    const visitedCount = this.#mode === 'success'
      ? Math.min(6, Math.floor(this.#modeElapsed * 4.5) + 1)
      : 0;

    nodeMap.forEach((node) => {
      const style = this.#getNodeVisualState(node.id, visitedCount);
      ctx.save();
      if (sprite) {
        ctx.drawImage(sprite, node.x - 18, node.y - 18, 36, 36);
      } else {
        ctx.fillStyle = style.fill;
        ctx.strokeStyle = style.stroke;
        ctx.lineWidth = 2.6;
        ctx.shadowColor = style.stroke;
        ctx.shadowBlur = style.glow;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 13px "Orbitron", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.id, node.x, node.y + 0.5);
      ctx.restore();
    });
  }

  #getNodeVisualState(nodeId, visitedCount) {
    if (this.#mode === 'success') {
      const orderIdx = this.#algorithm.solutionOrder.indexOf(nodeId);
      if (orderIdx >= 0 && orderIdx < visitedCount) {
        return { fill: '#0b3822', stroke: '#22ff88', glow: 14 };
      }
    }
    if (this.#mode === 'bug') {
      const isStalled = (this.#bugType === 'deadlock' || this.#bugType === 'unvisited_leak')
        && ['D', 'E', 'F'].includes(nodeId);
      if (isStalled) return { fill: '#191014', stroke: '#7a333c', glow: 2 };
      const pulse = Math.sin(this.#modeElapsed * 16) > 0;
      return { fill: '#3d0910', stroke: pulse ? '#ff2a3c' : '#ff9900', glow: 14 };
    }
    if (nodeId === 'A') {
      return { fill: '#0b2d3c', stroke: '#00f0ff', glow: 12 };
    }
    return { fill: '#0e1926', stroke: '#4db8d8', glow: 5 };
  }

  #isSolutionEdge(edge, activeEdgeCount) {
    if (this.#mode !== 'success') return false;
    const idx = this.#algorithm.solutionEdges.findIndex(
      ([u, v]) => (u === edge.from && v === edge.to) || (!this.#algorithm.directed && u === edge.to && v === edge.from)
    );
    return idx >= 0 && idx < activeEdgeCount;
  }

  #isBugEdge(edge) {
    if (this.#mode !== 'bug') return false;
    if (this.#bugType === 'cycle_created' || this.#bugType === 'infinite_loop') {
      return ['A', 'B', 'C'].includes(edge.from) && ['A', 'B', 'C'].includes(edge.to);
    }
    if (this.#bugType === 'wrong_weight') {
      return (edge.weight || 0) >= 5;
    }
    return Math.sin(this.#modeElapsed * 14) > 0;
  }
}
