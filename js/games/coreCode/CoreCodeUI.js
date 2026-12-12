import { CORE_CODE_EVENTS, CORE_CODE_STATES } from './CoreCodeEngine.js';
import { CORE_CODE_NAMESPACE } from './data/locales.js';

const BUG_LABEL_KEYS = Object.freeze({
  infinite_loop: 'bugInfiniteLoop',
  wrong_order: 'bugWrongOrder',
  cycle_created: 'bugCycleCreated',
  wrong_weight: 'bugWrongWeight',
  unvisited_leak: 'bugUnvisitedLeak',
  deadlock: 'bugDeadlock'
});

export class CoreCodeUI {
  #bus;
  #i18n;
  #audio;
  #navigation;
  #difficulties;
  #containerEl;

  #els = {};
  #optionButtons = new Map();
  #currentOptions = [];
  #currentAlgorithm = null;
  #currentState = CORE_CODE_STATES.SELECT_DIFFICULTY;
  #shakeTimerId = null;

  constructor({ bus, i18n, audio, navigation, difficulties, containerEl }) {
    this.#bus = bus;
    this.#i18n = i18n;
    this.#audio = audio;
    this.#navigation = navigation;
    this.#difficulties = difficulties;
    this.#containerEl = containerEl;

    this.#mountTemplate();
    this.#cacheElements();
    this.#renderDifficulties();
    this.#applyStaticTexts();
    this.#bindDomEvents();
    this.#bindBusEvents();
  }

  handleKeyDown(event) {
    if (event.repeat || this.#currentState !== CORE_CODE_STATES.PLAYING) return;
    const idx = Number(event.key) - 1;
    if (idx >= 0 && idx < this.#currentOptions.length) {
      const opt = this.#currentOptions[idx];
      const btn = this.#optionButtons.get(opt.id);
      if (btn && !btn.disabled) {
        this.#audio.unlock();
        this.#bus.publish(CORE_CODE_EVENTS.ACTION_SUBMIT_PATCH, { optionId: opt.id });
      }
    }
  }

  refreshLocale(snapshot) {
    this.#applyStaticTexts();
    this.#renderDifficulties();
    if (snapshot.algorithm) {
      this.#currentAlgorithm = snapshot.algorithm;
      this.#currentOptions = snapshot.options;
      this.#renderPhaseHeader(snapshot.algorithm, snapshot.phaseIndex, snapshot.totalPhases);
      this.#renderCodeBlock(snapshot.algorithm, null, 'gap');
      this.#renderPatchOptions(snapshot.options);
    }
    if (snapshot.lastFeedback) {
      this.#renderFeedbackText(snapshot.lastFeedback);
    } else if (snapshot.state === CORE_CODE_STATES.PLAYING) {
      this.#els.diagText.textContent = this.#t('statusReady');
    } else if (snapshot.state === CORE_CODE_STATES.SELECT_DIFFICULTY) {
      this.#els.diagText.textContent = this.#t('statusStandby');
    }
    if (snapshot.lastEndgame) {
      this.#renderEndgame(snapshot.lastEndgame.isVictory, snapshot.lastEndgame.payload);
    }
  }

  destroy() {
    clearTimeout(this.#shakeTimerId);
    this.#shakeTimerId = null;
    this.#optionButtons.clear();
    document.body.classList.remove('meltdown-ambient');
  }

  #mountTemplate() {
    this.#containerEl.innerHTML = `
      <section class="scene-core-code" data-state="SELECT_DIFFICULTY">
        <canvas class="cc-effects-canvas" id="cc-effects-canvas"></canvas>

        <div class="cc-shell">
          <!-- Top Control Room HUD -->
          <header class="cc-hud">
            <div class="cc-hud-cell">
              <span class="cc-hud-lbl" id="cc-lbl-patch"></span>
              <span class="cc-hud-val cc-cyan" id="cc-patch-val">1 / 6</span>
            </div>
            <div class="cc-hud-cell">
              <span class="cc-hud-lbl" id="cc-lbl-time"></span>
              <span class="cc-hud-val cc-amber" id="cc-time-val">∞</span>
            </div>
            <div class="cc-hud-cell">
              <span class="cc-hud-lbl" id="cc-lbl-temp"></span>
              <span class="cc-hud-val cc-temp" id="cc-temp-val">20%</span>
            </div>
            <div class="cc-hud-cell">
              <span class="cc-hud-lbl" id="cc-lbl-score"></span>
              <span class="cc-hud-val cc-green" id="cc-score-val">0</span>
            </div>
          </header>

          <!-- Timer & Temperature Mini Progress Bars -->
          <div class="cc-bars-row">
            <div class="cc-bar-track"><div class="cc-bar-fill cc-timer-fill" id="cc-timer-fill"></div></div>
            <div class="cc-bar-track"><div class="cc-bar-fill cc-temp-fill" id="cc-temp-fill"></div></div>
          </div>

          <!-- Panoramic 6-Node Graph Simulation Monitor -->
          <section class="cc-graph-monitor">
            <div class="cc-monitor-head">
              <span class="cc-algo-name" id="cc-algo-name">CORE:CODE</span>
              <span class="cc-sim-badge" id="cc-sim-badge"></span>
            </div>
            <div class="cc-graph-canvas-wrap">
              <canvas class="cc-graph-canvas" id="cc-graph-canvas"></canvas>
            </div>
          </section>

          <!-- Cybernetic Pseudocode Editor -->
          <section class="cc-code-terminal">
            <div class="cc-terminal-bar">
              <span class="cc-dot cc-dot-r"></span>
              <span class="cc-dot cc-dot-y"></span>
              <span class="cc-dot cc-dot-g"></span>
              <span class="cc-terminal-file" id="cc-terminal-file"></span>
              <span class="cc-complexity-tag" id="cc-complexity-tag">O(V + E)</span>
            </div>
            <pre class="cc-code-pre" id="cc-code-pre"></pre>
          </section>

          <!-- 3 Code Patch Options -->
          <section class="cc-options-list" id="cc-options-list" role="group"></section>

          <!-- Diagnostics Footer Strip -->
          <footer class="cc-diagnostics" id="cc-diagnostics" aria-live="polite">
            <span class="cc-diag-led"></span>
            <p class="cc-diag-text" id="cc-diag-text"></p>
          </footer>
        </div>

        <!-- Difficulty Selection Overlay -->
        <div class="cc-overlay" id="cc-diff-overlay">
          <div class="cc-modal">
            <div class="cc-modal-kicker" id="cc-diff-kicker"></div>
            <h1 class="cc-modal-title" id="cc-diff-title"></h1>
            <p class="cc-modal-sub" id="cc-diff-sub"></p>
            <div class="cc-diff-list" id="cc-diff-list"></div>
          </div>
        </div>

        <!-- Victory / Defeat Overlay -->
        <div class="cc-overlay hidden" id="cc-end-overlay">
          <div class="cc-modal">
            <div class="cc-modal-kicker" id="cc-end-kicker"></div>
            <h2 class="cc-modal-title" id="cc-end-title"></h2>
            <div class="cc-end-stats" id="cc-end-stats"></div>
            <div class="cc-end-actions">
              <button type="button" class="cc-btn cc-btn-primary" id="cc-btn-restart"></button>
              <button type="button" class="cc-btn cc-btn-secondary" id="cc-btn-diff"></button>
              <button type="button" class="cc-btn cc-btn-ghost" id="cc-btn-hub"></button>
            </div>
          </div>
        </div>

        <div class="cc-flash-overlay" id="cc-flash-overlay" aria-hidden="true"></div>
      </section>
    `;
  }

  #cacheElements() {
    const q = (sel) => this.#containerEl.querySelector(sel);
    this.#els = {
      root: q('.scene-core-code'),
      lblPatch: q('#cc-lbl-patch'),
      lblTime: q('#cc-lbl-time'),
      lblTemp: q('#cc-lbl-temp'),
      lblScore: q('#cc-lbl-score'),
      patchVal: q('#cc-patch-val'),
      timeVal: q('#cc-time-val'),
      tempVal: q('#cc-temp-val'),
      scoreVal: q('#cc-score-val'),
      timerFill: q('#cc-timer-fill'),
      tempFill: q('#cc-temp-fill'),
      algoName: q('#cc-algo-name'),
      simBadge: q('#cc-sim-badge'),
      terminalFile: q('#cc-terminal-file'),
      complexityTag: q('#cc-complexity-tag'),
      codePre: q('#cc-code-pre'),
      optionsList: q('#cc-options-list'),
      diagnostics: q('#cc-diagnostics'),
      diagText: q('#cc-diag-text'),
      diffOverlay: q('#cc-diff-overlay'),
      diffKicker: q('#cc-diff-kicker'),
      diffTitle: q('#cc-diff-title'),
      diffSub: q('#cc-diff-sub'),
      diffList: q('#cc-diff-list'),
      endOverlay: q('#cc-end-overlay'),
      endKicker: q('#cc-end-kicker'),
      endTitle: q('#cc-end-title'),
      endStats: q('#cc-end-stats'),
      btnRestart: q('#cc-btn-restart'),
      btnDiff: q('#cc-btn-diff'),
      btnHub: q('#cc-btn-hub'),
      flashOverlay: q('#cc-flash-overlay')
    };
  }

  #applyStaticTexts() {
    this.#els.lblPatch.textContent = this.#t('patchLabel');
    this.#els.lblTime.textContent = this.#t('timeLabel');
    this.#els.lblTemp.textContent = this.#t('tempLabel');
    this.#els.lblScore.textContent = this.#t('scoreLabel');
    this.#els.terminalFile.textContent = this.#t('terminalFile');
    this.#els.simBadge.textContent = this.#t('simIdleBadge');
    this.#els.diffKicker.textContent = this.#t('kicker');
    this.#els.diffTitle.textContent = this.#t('title');
    this.#els.diffSub.textContent = this.#t('subtitle');
    this.#els.btnRestart.textContent = this.#t('btnRestart');
    this.#els.btnDiff.textContent = this.#t('btnChangeDiff');
    this.#els.btnHub.textContent = this.#t('btnBackHub');
    if (this.#currentState === CORE_CODE_STATES.SELECT_DIFFICULTY) {
      this.#els.diagText.textContent = this.#t('statusStandby');
    }
  }

  #renderDifficulties() {
    this.#els.diffList.innerHTML = '';
    this.#difficulties.forEach((diff) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cc-diff-card';
      btn.dataset.accent = diff.accent;
      btn.innerHTML = `
        <div class="cc-diff-top">
          <span class="cc-diff-name">${this.#i18n.localize(diff.name)}</span>
          <span class="cc-diff-badge">${this.#i18n.localize(diff.badge)}</span>
        </div>
        <div class="cc-diff-desc">${this.#i18n.localize(diff.description)}</div>
      `;
      btn.addEventListener('mouseenter', () => this.#audio.playUiHover());
      btn.addEventListener('click', () => {
        this.#audio.unlock();
        this.#audio.playUiClick();
        this.#bus.publish(CORE_CODE_EVENTS.ACTION_SELECT_DIFFICULTY, { difficultyId: diff.id });
      });
      this.#els.diffList.appendChild(btn);
    });
  }

  #bindDomEvents() {
    [this.#els.btnRestart, this.#els.btnDiff, this.#els.btnHub].forEach((btn) => {
      btn.addEventListener('mouseenter', () => this.#audio.playUiHover());
    });
    this.#els.btnRestart.addEventListener('click', () => {
      this.#audio.playUiClick();
      this.#bus.publish(CORE_CODE_EVENTS.ACTION_RESTART);
    });
    this.#els.btnDiff.addEventListener('click', () => {
      this.#audio.playUiClick();
      this.#bus.publish(CORE_CODE_EVENTS.ACTION_OPEN_DIFFICULTY);
    });
    this.#els.btnHub.addEventListener('click', () => {
      this.#audio.playUiClick();
      this.#navigation.goToHub();
    });
  }

  #bindBusEvents() {
    const bus = this.#bus;
    bus.subscribe(CORE_CODE_EVENTS.ON_STATE_CHANGED, ({ state }) => this.#handleStateChange(state));
    bus.subscribe(CORE_CODE_EVENTS.ON_TEMP_CHANGED, (p) => this.#updateTemp(p));
    bus.subscribe(CORE_CODE_EVENTS.ON_SCORE_CHANGED, ({ score }) => {
      this.#els.scoreVal.textContent = String(score);
    });
    bus.subscribe(CORE_CODE_EVENTS.ON_TIMER_TICK, (p) => this.#updateTimer(p));
    bus.subscribe(CORE_CODE_EVENTS.ON_PHASE_LOADED, (p) => this.#handlePhaseLoaded(p));
    bus.subscribe(CORE_CODE_EVENTS.ON_PATCH_CORRECT, (p) => this.#handlePatchCorrect(p));
    bus.subscribe(CORE_CODE_EVENTS.ON_PATCH_WRONG, (p) => this.#handlePatchWrong(p));
    bus.subscribe(CORE_CODE_EVENTS.ON_PHASE_TIMEOUT, (p) => this.#handleTimeout(p));
    bus.subscribe(CORE_CODE_EVENTS.ON_VICTORY, (p) => this.#renderEndgame(true, p));
    bus.subscribe(CORE_CODE_EVENTS.ON_DEFEAT, (p) => this.#renderEndgame(false, p));
  }

  #handleStateChange(state) {
    this.#currentState = state;
    this.#els.root.dataset.state = state;
    this.#els.diffOverlay.classList.toggle('hidden', state !== CORE_CODE_STATES.SELECT_DIFFICULTY);
    const isEnd = state === CORE_CODE_STATES.VICTORY || state === CORE_CODE_STATES.DEFEAT;
    this.#els.endOverlay.classList.toggle('hidden', !isEnd);
  }

  #updateTemp({ temperature, isCritical }) {
    this.#els.tempVal.textContent = `${Math.round(temperature)}%`;
    this.#els.tempFill.style.width = `${temperature}%`;
    this.#els.root.classList.toggle('is-critical', isCritical);
    document.body.classList.toggle('meltdown-ambient', isCritical);
  }

  #updateTimer({ unlimited, remainingMs, ratio }) {
    if (unlimited) {
      this.#els.timeVal.textContent = this.#t('noTimerSymbol');
      this.#els.timerFill.style.width = '100%';
      this.#els.timerFill.dataset.urgency = 'safe';
      return;
    }
    this.#els.timeVal.textContent = `${Math.ceil(remainingMs / 1000)}s`;
    this.#els.timerFill.style.width = `${Math.max(0, ratio * 100)}%`;
    this.#els.timerFill.dataset.urgency = ratio > 0.5 ? 'safe' : ratio > 0.25 ? 'warn' : 'danger';
  }

  #handlePhaseLoaded({ algorithm, options, phaseIndex, totalPhases }) {
    this.#currentAlgorithm = algorithm;
    this.#currentOptions = options;
    this.#renderPhaseHeader(algorithm, phaseIndex, totalPhases);
    this.#renderCodeBlock(algorithm, null, 'gap');
    this.#renderPatchOptions(options);
    this.#setDiagnostics('neutral', this.#t('statusReady'));
    this.#els.simBadge.textContent = this.#t('simIdleBadge');
    this.#els.simBadge.dataset.mode = 'idle';
  }

  #renderPhaseHeader(algorithm, phaseIndex, totalPhases) {
    this.#els.patchVal.textContent = `${phaseIndex + 1} / ${totalPhases}`;
    this.#els.algoName.textContent = this.#i18n.localize(algorithm.name);
    this.#els.complexityTag.textContent = algorithm.complexity;
  }

  #renderCodeBlock(algorithm, injectedCode, mode) {
    const lines = this.#i18n.localize(algorithm.codeLines) || [];
    const html = lines.map((line, idx) => {
      const escaped = this.#escapeHtml(line);
      const rendered = escaped.includes('___GAP___')
        ? escaped.replace('___GAP___', this.#buildGapSpan(injectedCode, mode))
        : escaped;
      return `<div class="cc-code-line"><span class="cc-ln">${idx + 1}</span><span class="cc-src">${rendered}</span></div>`;
    }).join('');
    this.#els.codePre.innerHTML = html;
  }

  #buildGapSpan(injectedCode, mode) {
    const label = injectedCode ? this.#escapeHtml(injectedCode) : this.#escapeHtml(this.#t('gapPlaceholder'));
    return `<span class="cc-gap cc-gap-${mode}">${label}</span>`;
  }

  #renderPatchOptions(options) {
    this.#els.optionsList.innerHTML = '';
    this.#optionButtons.clear();
    options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cc-patch-btn';
      btn.innerHTML = `
        <span class="cc-patch-key">${idx + 1}</span>
        <code class="cc-patch-code">${this.#escapeHtml(this.#i18n.localize(opt.code))}</code>
      `;
      btn.addEventListener('mouseenter', () => {
        if (!btn.disabled) this.#audio.playUiHover();
      });
      btn.addEventListener('click', () => {
        this.#audio.unlock();
        this.#bus.publish(CORE_CODE_EVENTS.ACTION_SUBMIT_PATCH, { optionId: opt.id });
      });
      this.#optionButtons.set(opt.id, btn);
      this.#els.optionsList.appendChild(btn);
    });
  }

  #handlePatchCorrect({ algorithm, option }) {
    this.#disableOptions();
    const btn = this.#optionButtons.get(option.id);
    if (btn) btn.classList.add('is-correct');
    this.#renderCodeBlock(algorithm, this.#i18n.localize(option.code), 'ok');
    this.#els.simBadge.textContent = this.#t('simOkBadge');
    this.#els.simBadge.dataset.mode = 'ok';
    this.#setDiagnostics('ok', this.#i18n.localize(option.feedback));
    this.#triggerFlash('ok');
  }

  #handlePatchWrong({ algorithm, selectedOption, correctOption, bugType }) {
    this.#disableOptions();
    const wrongBtn = this.#optionButtons.get(selectedOption.id);
    if (wrongBtn) wrongBtn.classList.add('is-wrong');
    if (correctOption) {
      const rightBtn = this.#optionButtons.get(correctOption.id);
      if (rightBtn) rightBtn.classList.add('is-hint-correct');
    }
    this.#renderCodeBlock(algorithm, this.#i18n.localize(selectedOption.code), 'bug');
    this.#els.simBadge.textContent = this.#t(BUG_LABEL_KEYS[bugType] || 'bugInfiniteLoop');
    this.#els.simBadge.dataset.mode = 'bug';
    this.#setDiagnostics('bug', this.#i18n.localize(selectedOption.feedback));
    this.#triggerFlash('bug');
    this.#triggerShake();
  }

  #handleTimeout({ correctOption }) {
    this.#disableOptions();
    if (correctOption) {
      const rightBtn = this.#optionButtons.get(correctOption.id);
      if (rightBtn) rightBtn.classList.add('is-hint-correct');
    }
    this.#els.simBadge.textContent = this.#t('bugInfiniteLoop');
    this.#els.simBadge.dataset.mode = 'bug';
    this.#setDiagnostics('bug', this.#t('statusTimeout'));
    this.#triggerFlash('bug');
    this.#triggerShake();
  }

  #renderFeedbackText(feedback) {
    if (feedback.type === 'timeout') {
      this.#els.diagText.textContent = this.#t('statusTimeout');
      return;
    }
    if (feedback.option) {
      this.#els.diagText.textContent = this.#i18n.localize(feedback.option.feedback);
    }
  }

  #renderEndgame(isVictory, { score, stats }) {
    this.#els.endKicker.textContent = this.#t(isVictory ? 'victoryKicker' : 'defeatKicker');
    this.#els.endTitle.textContent = this.#t(isVictory ? 'victoryTitle' : 'defeatTitle');
    this.#els.endTitle.dataset.outcome = isVictory ? 'victory' : 'defeat';

    const total = stats.correct + stats.wrong;
    const accuracy = total > 0 ? Math.round((stats.correct / total) * 100) : 0;
    this.#els.endStats.innerHTML = `
      <div class="cc-stat"><span class="cc-stat-v">${score}</span><span class="cc-stat-l">${this.#t('statScore')}</span></div>
      <div class="cc-stat"><span class="cc-stat-v">${accuracy}%</span><span class="cc-stat-l">${this.#t('statAccuracy')}</span></div>
      <div class="cc-stat"><span class="cc-stat-v">${stats.patchesCompiled}/6</span><span class="cc-stat-l">${this.#t('statPatches')}</span></div>
    `;
  }

  #setDiagnostics(mode, text) {
    this.#els.diagnostics.dataset.mode = mode;
    this.#els.diagText.textContent = text;
  }

  #disableOptions() {
    this.#optionButtons.forEach((btn) => {
      btn.disabled = true;
    });
  }

  #triggerFlash(mode) {
    const el = this.#els.flashOverlay;
    el.dataset.mode = mode;
    el.classList.remove('active');
    void el.offsetWidth;
    el.classList.add('active');
  }

  #triggerShake() {
    clearTimeout(this.#shakeTimerId);
    this.#els.root.classList.remove('is-shaking');
    void this.#els.root.offsetWidth;
    this.#els.root.classList.add('is-shaking');
    this.#shakeTimerId = setTimeout(() => this.#els.root.classList.remove('is-shaking'), 400);
  }

  #t(key) {
    return this.#i18n.t(key, CORE_CODE_NAMESPACE);
  }

  #escapeHtml(text) {
    return String(text)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
  }
}
