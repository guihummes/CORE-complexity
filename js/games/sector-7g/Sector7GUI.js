import { EVENTS } from '../../core/EventBus.js';
import { GAME_STATES } from './Sector7GEngine.js';

export class Sector7GUI {
  #eventBus;
  #audio;
  #complexityOptions;
  #difficulties;
  #uiTexts;
  #containerEl;

  #els = {};
  #buttonMap = new Map();
  #thermoBars = [];

  #typeTimerId = null;
  #decodeTimerId = null;
  #armsTimerId = null;
  #visorTimerId = null;
  #degreeTimerId = null;

  #displayedDegrees = null;
  #targetDegrees = 1610;
  #thermalOffset = 0;
  #thermalTickCounter = 0;
  #isMeltdown = false;
  #currentState = GAME_STATES.SELECT_DIFFICULTY;
  #language = 'pt';

  constructor({
    eventBus,
    audio,
    complexityOptions,
    difficulties,
    uiTexts,
    containerEl,
    defaultLanguage = 'pt'
  }) {
    this.#eventBus = eventBus;
    this.#audio = audio;
    this.#complexityOptions = complexityOptions;
    this.#difficulties = difficulties;
    this.#uiTexts = uiTexts;
    this.#containerEl = containerEl;
    this.#language = defaultLanguage;

    this.#cacheElements(containerEl);
    this.#renderDifficulties();
    this.#renderComplexityButtons();
    this.#renderThermometerBars();
    this.#applyStaticTexts();
    this.#bindDomEvents();
    this.#bindBusEvents();
  }

  handleKeyDown(event) {
    if (event.repeat) return;
    this.#audio.unlock();

    if (this.#currentState === GAME_STATES.PLAYING) {
      const match = this.#complexityOptions.find((opt) => opt.keyHint === event.key);
      if (match) {
        this.#eventBus.publish(EVENTS.ACTION_SUBMIT_ANSWER, { complexity: match.id });
      }
      return;
    }

    if (this.#currentState === GAME_STATES.INTRO && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      this.#eventBus.publish(EVENTS.ACTION_ADVANCE_INTRO);
    }
  }

  destroy() {
    clearInterval(this.#typeTimerId);
    clearInterval(this.#decodeTimerId);
    clearInterval(this.#degreeTimerId);
    clearTimeout(this.#armsTimerId);
    clearTimeout(this.#visorTimerId);
    this.#typeTimerId = null;
    this.#decodeTimerId = null;
    this.#degreeTimerId = null;
    this.#armsTimerId = null;
    this.#visorTimerId = null;
    document.body.classList.remove('meltdown-ambient');
    this.#buttonMap.clear();
    this.#thermoBars = [];
  }

  #cacheElements(root) {
    const q = (id) => root.querySelector(`#${id}`);
    this.#els = {
      chassis: q('console-chassis'),
      damageFlash: q('damage-flash'),
      successFlash: q('success-flash'),
      tempDegrees: q('temp-degrees'),
      tempPercent: q('temp-percent-badge'),
      scoreLabel: q('score-label'),
      scoreValue: q('score-value'),
      scorePopup: q('score-popup'),
      streakBadge: q('streak-badge'),
      gaugeNeedle1: q('gauge-needle-1'),
      gaugeNeedle2: q('gauge-needle-2'),
      chamberStatus: q('chamber-status-text'),
      armsSvg: q('robotic-arms-svg'),
      thermometerBars: q('thermometer-bars'),
      challengeBar: q('challenge-bar'),
      challengeText: q('challenge-text'),
      complexityGrid: q('complexity-buttons'),
      aiAvatar: q('ai-avatar'),
      aiText: q('ai-text'),
      aiControls: q('ai-controls'),
      btnIntroNext: q('btn-intro-next'),
      btnIntroSkip: q('btn-intro-skip'),
      difficultyOverlay: q('difficulty-overlay'),
      difficultyList: q('difficulty-list'),
      diffKicker: q('diff-kicker'),
      diffTitle: q('diff-title'),
      diffSubtitle: q('diff-subtitle'),
      skipIntroCheckbox: q('checkbox-skip-intro'),
      skipIntroText: q('skip-intro-text'),
      difficultyPill: q('difficulty-pill'),
      endgameOverlay: q('endgame-overlay'),
      endgameKicker: q('endgame-kicker'),
      endgameTitle: q('endgame-title'),
      endgameStats: q('endgame-stats'),
      btnRestart: q('btn-restart'),
      btnChangeDiff: q('btn-change-diff')
    };
  }

  #renderDifficulties() {
    this.#els.difficultyList.innerHTML = '';
    this.#difficulties.forEach((diff) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'diff-card';
      btn.dataset.accent = diff.accent;
      btn.innerHTML = `
        <div class="diff-card-top">
          <span class="diff-name">${this.#localize(diff.name)}</span>
          <span class="diff-badge">${this.#localize(diff.badge)}</span>
        </div>
        <div class="diff-desc">${this.#localize(diff.description)}</div>
      `;
      btn.addEventListener('mouseenter', () => this.#eventBus.publish(EVENTS.ACTION_UI_HOVER));
      btn.addEventListener('click', () => {
        this.#audio.unlock();
        this.#eventBus.publish(EVENTS.ACTION_SELECT_DIFFICULTY, {
          difficultyId: diff.id,
          skipIntro: this.#els.skipIntroCheckbox.checked
        });
      });
      this.#els.difficultyList.appendChild(btn);
    });
  }

  #renderComplexityButtons() {
    const wasEnabled = this.#currentState === GAME_STATES.PLAYING;
    this.#els.complexityGrid.innerHTML = '';
    this.#buttonMap.clear();
    this.#complexityOptions.forEach((option) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `complexity-btn ${option.themeClass}`;
      btn.disabled = !wasEnabled;
      btn.innerHTML = `
        <img src="${option.frameImage}" alt="" class="btn-frame-img" draggable="false" />
        <span class="btn-key-hint">${option.keyHint}</span>
        <span class="btn-big-o">${option.label}</span>
        <span class="btn-subtitle">${this.#localize(option.subtitle)}</span>
      `;
      btn.addEventListener('mouseenter', () => {
        if (!btn.disabled) this.#eventBus.publish(EVENTS.ACTION_UI_HOVER);
      });
      btn.addEventListener('click', () => {
        this.#audio.unlock();
        this.#eventBus.publish(EVENTS.ACTION_SUBMIT_ANSWER, { complexity: option.id });
      });
      this.#buttonMap.set(option.id, btn);
      this.#els.complexityGrid.appendChild(btn);
    });
  }

  #renderThermometerBars() {
    const totalBars = 24;
    this.#els.thermometerBars.innerHTML = '';
    this.#thermoBars = [];
    for (let i = 0; i < totalBars; i += 1) {
      const bar = document.createElement('span');
      const ratio = i / (totalBars - 1);
      const hue = Math.round(214 * Math.pow(1 - ratio, 1.15));
      bar.className = 'thermo-bar';
      bar.style.setProperty('--bar-color', `hsl(${hue}, 100%, 54%)`);
      this.#els.thermometerBars.appendChild(bar);
      this.#thermoBars.push(bar);
    }
  }

  #bindDomEvents() {
    const hoverTargets = [
      this.#els.btnIntroNext,
      this.#els.btnIntroSkip,
      this.#els.btnRestart,
      this.#els.btnChangeDiff
    ];
    hoverTargets.forEach((el) => {
      el.addEventListener('mouseenter', () => this.#eventBus.publish(EVENTS.ACTION_UI_HOVER));
    });

    this.#els.skipIntroCheckbox.addEventListener('change', () => {
      this.#audio.unlock();
      this.#eventBus.publish(EVENTS.ACTION_UI_CLICK);
    });
    this.#els.btnIntroNext.addEventListener('click', () => {
      this.#audio.unlock();
      this.#eventBus.publish(EVENTS.ACTION_ADVANCE_INTRO);
    });
    this.#els.btnIntroSkip.addEventListener('click', () => {
      this.#audio.unlock();
      this.#eventBus.publish(EVENTS.ACTION_UI_CLICK);
      this.#eventBus.publish(EVENTS.ACTION_SKIP_INTRO);
    });
    this.#els.btnRestart.addEventListener('click', () => {
      this.#audio.unlock();
      this.#eventBus.publish(EVENTS.ACTION_UI_CLICK);
      this.#eventBus.publish(EVENTS.ACTION_RESTART_GAME);
    });
    this.#els.btnChangeDiff.addEventListener('click', () => {
      this.#audio.unlock();
      this.#eventBus.publish(EVENTS.ACTION_UI_CLICK);
      this.#eventBus.publish(EVENTS.ACTION_OPEN_DIFFICULTY);
    });
  }

  #bindBusEvents() {
    const bus = this.#eventBus;
    bus.subscribe(EVENTS.ON_LANGUAGE_CHANGED, (payload) => this.#handleLanguageChanged(payload));
    bus.subscribe(EVENTS.ON_STATE_CHANGED, (payload) => this.#handleStateChange(payload));
    bus.subscribe(EVENTS.ON_TEMP_CHANGED, (payload) => this.#updateTelemetry(payload));
    bus.subscribe(EVENTS.ON_SCORE_CHANGED, (payload) => this.#updateScore(payload));
    bus.subscribe(EVENTS.ON_FAKEOUT_BEAT_DROP, () => this.#handleBeatDropVisor());
    bus.subscribe(EVENTS.ON_CHALLENGE_LOADED, (payload) => this.#displayChallenge(payload));
    bus.subscribe(EVENTS.ON_ANSWER_CORRECT, (payload) => this.#handleCorrectFeedback(payload));
    bus.subscribe(EVENTS.ON_ANSWER_WRONG, (payload) => this.#handleWrongFeedback(payload));
    bus.subscribe(EVENTS.ON_ROUND_TIMEOUT, (payload) => this.#handleWrongFeedback(payload));
    bus.subscribe(EVENTS.TRIGGER_MELTDOWN, () => this.#setMeltdownVisual(true));
    bus.subscribe(EVENTS.EXIT_MELTDOWN, () => this.#setMeltdownVisual(false));
    bus.subscribe(EVENTS.ON_DIALOGUE_SHOW, (payload) => this.#showDialogue(payload));
    bus.subscribe(EVENTS.ON_VICTORY, (payload) => this.#showEndgame(true, payload));
    bus.subscribe(EVENTS.ON_DEFEAT, (payload) => this.#showEndgame(false, payload));
  }

  #handleLanguageChanged({ language, state, difficulty, challenge, temperature, isMeltdown, endgame }) {
    this.#language = language;
    this.#applyStaticTexts();
    this.#renderDifficulties();
    this.#renderComplexityButtons();

    if (difficulty) {
      this.#els.difficultyPill.textContent = this.#localize(difficulty.badge);
    }
    this.#updateStateChallengeLabel(state, challenge);
    this.#updateStatusLabel({ state, temperature, isMeltdown });
    if (endgame) {
      this.#showEndgame(endgame.isVictory, endgame.payload);
    }
  }

  #applyStaticTexts() {
    const t = this.#texts();
    this.#els.diffKicker.textContent = t.overlayKicker;
    this.#els.diffTitle.textContent = t.overlayTitle;
    this.#els.diffSubtitle.textContent = t.overlaySubtitle;
    this.#els.skipIntroText.textContent = t.skipIntroCheckbox;
    this.#els.btnIntroSkip.textContent = t.skipIntroBtn;
    this.#els.btnRestart.textContent = t.btnRestart;
    this.#els.btnChangeDiff.textContent = t.btnChangeDiff;
    this.#els.scoreLabel.textContent = t.scoreLabel;
  }

  #handleStateChange({ state, difficulty }) {
    this.#currentState = state;
    this.#els.chassis.dataset.state = state;
    this.#els.chassis.classList.remove('defeat-glitch');

    if (difficulty) {
      this.#els.difficultyPill.textContent = this.#localize(difficulty.badge);
    }
    this.#els.difficultyOverlay.classList.toggle('hidden', state !== GAME_STATES.SELECT_DIFFICULTY);
    const isEndgame = state === GAME_STATES.VICTORY || state === GAME_STATES.DEFEAT;
    this.#els.endgameOverlay.classList.toggle('hidden', !isEndgame);
    this.#setButtonsEnabled(state === GAME_STATES.PLAYING);
    this.#updateStateChallengeLabel(state, null);
  }

  #updateStateChallengeLabel(state, challenge) {
    const t = this.#texts();
    if (state === GAME_STATES.PLAYING && challenge) {
      this.#els.challengeText.textContent = `${this.#localize(challenge.name)}?`;
    } else if (state === GAME_STATES.INTRO) {
      this.#els.challengeText.textContent = t.introBriefing;
    } else if (state === GAME_STATES.FAKEOUT) {
      this.#els.challengeText.textContent = t.loadingMusic;
    } else if (state === GAME_STATES.SELECT_DIFFICULTY) {
      this.#els.challengeText.textContent = t.waitingCredentials;
    }
  }

  #updateTelemetry({ temperature, degrees, isMeltdown }) {
    this.#targetDegrees = degrees;
    this.#isMeltdown = isMeltdown;
    if (this.#displayedDegrees === null) {
      this.#displayedDegrees = degrees;
      this.#els.tempDegrees.textContent = `${degrees}°`;
      this.#startDegreeTicker();
    }
    this.#els.tempPercent.textContent = `${Math.round(temperature)}%`;
    this.#updateThermometerBars(temperature);

    const angle1 = -125 + (temperature / 100) * 250;
    const angle2 = -115 + (temperature / 100) * 235 + (isMeltdown ? 12 : 0);
    this.#els.gaugeNeedle1.style.transform = `rotate(${angle1}deg)`;
    this.#els.gaugeNeedle2.style.transform = `rotate(${angle2}deg)`;
    this.#updateStatusLabel({ state: this.#currentState, temperature, isMeltdown });
  }

  #startDegreeTicker() {
    clearInterval(this.#degreeTimerId);
    this.#degreeTimerId = setInterval(() => this.#tickDegrees(), 24);
  }

  #tickDegrees() {
    this.#updateThermalDrift();
    const goal = Math.max(0, this.#targetDegrees + this.#thermalOffset);
    const diff = goal - this.#displayedDegrees;
    if (diff === 0) return;

    const absDiff = Math.abs(diff);
    const step = absDiff <= 45 ? 1 : Math.min(13, Math.ceil(absDiff / 18));
    this.#displayedDegrees += Math.sign(diff) * step;
    this.#els.tempDegrees.textContent = `${this.#displayedDegrees}°`;
  }

  #updateThermalDrift() {
    if (this.#currentState === GAME_STATES.VICTORY) {
      this.#thermalOffset = 0;
      return;
    }
    this.#thermalTickCounter += 1;
    const cadence = this.#isMeltdown ? 2 : 4;
    if (this.#thermalTickCounter % cadence !== 0) return;

    const limit = this.#isMeltdown ? 12 : 4;
    const delta = Math.random() > 0.45 ? 1 : -1;
    this.#thermalOffset = Math.max(-limit, Math.min(limit, this.#thermalOffset + delta));
  }

  #updateStatusLabel({ state, temperature, isMeltdown }) {
    const t = this.#texts();
    if (state === GAME_STATES.VICTORY) {
      this.#els.chamberStatus.textContent = t.statusStable;
      return;
    }
    if (state === GAME_STATES.DEFEAT) {
      this.#els.chamberStatus.textContent = t.statusCollapse;
      return;
    }
    this.#els.chamberStatus.textContent = isMeltdown
      ? t.statusMeltdown
      : temperature >= 55
        ? t.statusAlert
        : t.statusOk;
  }

  #updateThermometerBars(temperature) {
    const litCount = Math.round((temperature / 100) * this.#thermoBars.length);
    this.#thermoBars.forEach((bar, idx) => {
      const isLit = idx < litCount;
      bar.classList.toggle('is-lit', isLit);
      bar.classList.toggle('is-peak', isLit && idx === litCount - 1);
    });
  }

  #updateScore({ score, delta, streak }) {
    this.#els.scoreValue.textContent = String(score);
    const showStreak = streak >= 2;
    this.#els.streakBadge.classList.toggle('hidden', !showStreak);
    if (showStreak) this.#els.streakBadge.textContent = `x${streak}`;
    if (delta > 0) this.#triggerScorePopup(`+${delta}`);
  }

  #triggerScorePopup(text) {
    const el = this.#els.scorePopup;
    el.textContent = text;
    el.classList.remove('hidden', 'pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  #handleBeatDropVisor() {
    this.#triggerVisorEntrance(this.#texts().initializingChallenge, false);
  }

  #displayChallenge({ challenge }) {
    this.#clearButtonFlashes();
    this.#triggerVisorEntrance(`${this.#localize(challenge.name)}?`, true);
  }

  #triggerVisorEntrance(targetText, scramble) {
    clearInterval(this.#decodeTimerId);
    clearTimeout(this.#visorTimerId);
    const { challengeBar, challengeText } = this.#els;

    challengeBar.classList.remove('is-entering', 'is-correct', 'is-wrong');
    challengeText.classList.remove('challenge-enter');
    void challengeBar.offsetWidth;
    challengeBar.classList.add('is-entering');
    challengeText.classList.add('challenge-enter');

    this.#visorTimerId = setTimeout(() => {
      challengeBar.classList.remove('is-entering');
    }, 480);

    if (!scramble) {
      challengeText.textContent = targetText;
      return;
    }
    this.#runCyberDecode(targetText);
  }

  #runCyberDecode(targetText) {
    const glyphs = '01#@$%&*+=?';
    let frame = 0;
    const totalFrames = 6;
    this.#decodeTimerId = setInterval(() => {
      frame += 1;
      const revealCount = Math.ceil((frame / totalFrames) * targetText.length);
      let out = targetText.slice(0, revealCount);
      for (let i = revealCount; i < targetText.length; i += 1) {
        out += targetText[i] === ' ' ? ' ' : glyphs[Math.floor(Math.random() * glyphs.length)];
      }
      this.#els.challengeText.textContent = out;
      if (frame >= totalFrames) {
        clearInterval(this.#decodeTimerId);
        this.#decodeTimerId = null;
        this.#els.challengeText.textContent = targetText;
      }
    }, 24);
  }

  #handleCorrectFeedback({ selectedComplexity }) {
    const btn = this.#buttonMap.get(selectedComplexity);
    if (btn) btn.classList.add('flash-correct');
    this.#els.challengeBar.classList.remove('is-wrong');
    this.#els.challengeBar.classList.add('is-correct');
    this.#triggerSuccessFlash();
    this.#triggerArmsAnimation('arms-recoil', 420);
  }

  #handleWrongFeedback({ selectedComplexity, expectedComplexity }) {
    if (selectedComplexity) {
      const wrongBtn = this.#buttonMap.get(selectedComplexity);
      if (wrongBtn) wrongBtn.classList.add('flash-wrong');
    }
    if (expectedComplexity) {
      const rightBtn = this.#buttonMap.get(expectedComplexity);
      if (rightBtn) rightBtn.classList.add('flash-hint-correct');
    }
    this.#els.challengeBar.classList.remove('is-correct');
    this.#els.challengeBar.classList.add('is-wrong');
    this.#triggerScreenShake();
    this.#triggerArmsAnimation('arms-tremble', 440);
  }

  #triggerSuccessFlash() {
    const { successFlash } = this.#els;
    successFlash.classList.remove('active');
    void successFlash.offsetWidth;
    successFlash.classList.add('active');
  }

  #triggerScreenShake() {
    const { chassis, damageFlash } = this.#els;
    chassis.classList.remove('shake');
    damageFlash.classList.remove('active');
    void chassis.offsetWidth;
    chassis.classList.add('shake');
    damageFlash.classList.add('active');
  }

  #triggerArmsAnimation(className, durationMs) {
    const arms = this.#els.armsSvg;
    clearTimeout(this.#armsTimerId);
    arms.classList.remove('arms-recoil', 'arms-tremble');
    void arms.offsetWidth;
    arms.classList.add(className);
    this.#armsTimerId = setTimeout(() => arms.classList.remove(className), durationMs);
  }

  #setMeltdownVisual(active) {
    this.#els.chassis.classList.toggle('meltdown', active);
    document.body.classList.toggle('meltdown-ambient', active);
  }

  #showDialogue({ text, mood, controls, instant = false }) {
    this.#els.aiAvatar.dataset.mood = mood || 'neutral';
    this.#renderDialogueControls(controls);
    if (instant) {
      clearInterval(this.#typeTimerId);
      this.#typeTimerId = null;
      this.#els.aiText.textContent = text;
      return;
    }
    this.#runTypewriter(text);
  }

  #renderDialogueControls(controls) {
    const hasIntro = controls && controls.type === 'intro';
    this.#els.aiControls.classList.toggle('hidden', !hasIntro);
    if (!hasIntro) return;
    this.#els.btnIntroNext.textContent = controls.buttonLabel;
    this.#els.btnIntroNext.classList.toggle('ready-btn', Boolean(controls.isReadyPrompt));
    this.#els.btnIntroSkip.classList.toggle('hidden', Boolean(controls.isReadyPrompt));
  }

  #runTypewriter(fullText) {
    clearInterval(this.#typeTimerId);
    this.#els.aiText.textContent = '';
    let idx = 0;

    this.#typeTimerId = setInterval(() => {
      idx += 2;
      this.#els.aiText.textContent = fullText.slice(0, idx);
      this.#eventBus.publish(EVENTS.ON_TYPING_CHAR);

      if (idx >= fullText.length) {
        clearInterval(this.#typeTimerId);
        this.#typeTimerId = null;
        this.#eventBus.publish(EVENTS.ON_DIALOGUE_COMPLETE);
      }
    }, 18);
  }

  #showEndgame(isVictory, { score, stats, reason }) {
    const t = this.#texts();
    this.#els.endgameKicker.textContent = isVictory
      ? (reason === 'core_cooled' ? t.kickerCooled : t.kickerScore)
      : t.kickerDefeat;
    this.#els.endgameTitle.textContent = isVictory ? t.titleVictory : t.titleDefeat;
    this.#els.endgameTitle.style.color = isVictory ? 'var(--neon-green)' : 'var(--neon-red)';

    const total = stats.correct + stats.wrong;
    const accuracy = total > 0 ? Math.round((stats.correct / total) * 100) : 0;
    this.#els.endgameStats.innerHTML = `
      <div class="stat-tile"><span class="stat-val">${score}</span><span class="stat-lbl">${t.statPoints}</span></div>
      <div class="stat-tile"><span class="stat-val">${accuracy}%</span><span class="stat-lbl">${t.statAccuracy}</span></div>
      <div class="stat-tile"><span class="stat-val">${stats.bestStreak}</span><span class="stat-lbl">${t.statStreak}</span></div>
    `;

    this.#els.chamberStatus.textContent = isVictory ? t.statusStable : t.statusCollapse;
    if (!isVictory) this.#els.chassis.classList.add('defeat-glitch');
  }

  #setButtonsEnabled(enabled) {
    this.#buttonMap.forEach((btn) => {
      btn.disabled = !enabled;
    });
  }

  #clearButtonFlashes() {
    this.#els.challengeBar.classList.remove('is-correct', 'is-wrong');
    this.#buttonMap.forEach((btn) => {
      btn.classList.remove('flash-correct', 'flash-wrong', 'flash-hint-correct');
    });
  }

  #texts() {
    return this.#uiTexts[this.#language] || this.#uiTexts.pt;
  }

  #localize(value) {
    if (value && typeof value === 'object') {
      return value[this.#language] || value.pt || '';
    }
    return value || '';
  }
}
