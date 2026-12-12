export const CORE_CODE_STATES = Object.freeze({
  SELECT_DIFFICULTY: 'SELECT_DIFFICULTY',
  PLAYING: 'PLAYING',
  VICTORY: 'VICTORY',
  DEFEAT: 'DEFEAT'
});

export const CORE_CODE_EVENTS = Object.freeze({
  ACTION_SELECT_DIFFICULTY: 'CC_ACTION_SELECT_DIFFICULTY',
  ACTION_SUBMIT_PATCH: 'CC_ACTION_SUBMIT_PATCH',
  ACTION_RESTART: 'CC_ACTION_RESTART',
  ACTION_OPEN_DIFFICULTY: 'CC_ACTION_OPEN_DIFFICULTY',

  ON_STATE_CHANGED: 'CC_ON_STATE_CHANGED',
  ON_TEMP_CHANGED: 'CC_ON_TEMP_CHANGED',
  ON_SCORE_CHANGED: 'CC_ON_SCORE_CHANGED',
  ON_TIMER_TICK: 'CC_ON_TIMER_TICK',
  ON_PHASE_LOADED: 'CC_ON_PHASE_LOADED',
  ON_PATCH_CORRECT: 'CC_ON_PATCH_CORRECT',
  ON_PATCH_WRONG: 'CC_ON_PATCH_WRONG',
  ON_PHASE_TIMEOUT: 'CC_ON_PHASE_TIMEOUT',
  ON_CRITICAL_CHANGED: 'CC_ON_CRITICAL_CHANGED',
  ON_VICTORY: 'CC_ON_VICTORY',
  ON_DEFEAT: 'CC_ON_DEFEAT'
});

export class CoreCodeEngine {
  #bus;
  #algorithms;
  #difficulties;
  #config;

  #state = CORE_CODE_STATES.SELECT_DIFFICULTY;
  #difficulty = null;
  #queue = [];
  #phaseIndex = 0;
  #currentOptions = [];
  #temperature = 20;
  #isCritical = false;
  #score = 0;
  #isTransitioning = false;
  #isPaused = false;

  #roundTimerId = null;
  #pendingTimeoutId = null;
  #roundStartTime = 0;
  #roundDurationMs = 0;
  #pausedRemainingMs = 0;

  #stats = { correct: 0, wrong: 0, streak: 0, bestStreak: 0, patchesCompiled: 0 };
  #lastFeedback = null;
  #lastEndgame = null;

  constructor({ bus, algorithms, difficulties, config }) {
    this.#bus = bus;
    this.#algorithms = algorithms;
    this.#difficulties = difficulties;
    this.#config = config;
    this.#difficulty = difficulties[1] || difficulties[0];
    this.#bindEvents();
  }

  init() {
    this.#resetMetrics();
    this.#setState(CORE_CODE_STATES.SELECT_DIFFICULTY);
    this.#publishTemp();
    this.#publishScore(0);
  }

  getSnapshot() {
    return {
      state: this.#state,
      difficulty: this.#difficulty,
      algorithm: this.#queue[this.#phaseIndex] || null,
      options: this.#currentOptions,
      phaseIndex: this.#phaseIndex,
      totalPhases: this.#queue.length || this.#algorithms.length,
      temperature: this.#temperature,
      isCritical: this.#isCritical,
      score: this.#score,
      stats: { ...this.#stats },
      lastFeedback: this.#lastFeedback,
      lastEndgame: this.#lastEndgame
    };
  }

  pause() {
    if (this.#isPaused || this.#state !== CORE_CODE_STATES.PLAYING) return;
    this.#isPaused = true;
    if (this.#difficulty.timeLimit !== null) {
      this.#pausedRemainingMs = Math.max(0, this.#roundDurationMs - (Date.now() - this.#roundStartTime));
      clearInterval(this.#roundTimerId);
      this.#roundTimerId = null;
    }
  }

  resume() {
    if (!this.#isPaused || this.#state !== CORE_CODE_STATES.PLAYING) return;
    this.#isPaused = false;
    if (!this.#isTransitioning && this.#difficulty.timeLimit !== null) {
      this.#roundStartTime = Date.now() - (this.#roundDurationMs - this.#pausedRemainingMs);
      this.#startTimer();
    }
  }

  destroy() {
    this.#clearTimers();
    this.#isPaused = false;
  }

  #bindEvents() {
    this.#bus.subscribe(CORE_CODE_EVENTS.ACTION_SELECT_DIFFICULTY, ({ difficultyId }) => {
      this.#startSession(difficultyId);
    });
    this.#bus.subscribe(CORE_CODE_EVENTS.ACTION_SUBMIT_PATCH, ({ optionId }) => {
      this.#handlePatchSubmission(optionId);
    });
    this.#bus.subscribe(CORE_CODE_EVENTS.ACTION_RESTART, () => {
      this.#startSession(this.#difficulty.id);
    });
    this.#bus.subscribe(CORE_CODE_EVENTS.ACTION_OPEN_DIFFICULTY, () => this.init());
  }

  #startSession(difficultyId) {
    const found = this.#difficulties.find((d) => d.id === difficultyId);
    if (!found) return;
    this.#difficulty = found;
    this.#resetMetrics();
    this.#queue = this.#shuffle([...this.#algorithms]);
    this.#phaseIndex = 0;
    this.#setState(CORE_CODE_STATES.PLAYING);
    this.#publishTemp();
    this.#publishScore(0);
    this.#loadPhase();
  }

  #loadPhase() {
    if (this.#state !== CORE_CODE_STATES.PLAYING) return;
    const algorithm = this.#queue[this.#phaseIndex];
    if (!algorithm) {
      this.#triggerVictory();
      return;
    }

    this.#isTransitioning = false;
    this.#lastFeedback = null;
    this.#currentOptions = this.#shuffle([...algorithm.options]);

    this.#bus.publish(CORE_CODE_EVENTS.ON_PHASE_LOADED, {
      algorithm,
      options: this.#currentOptions,
      phaseIndex: this.#phaseIndex,
      totalPhases: this.#queue.length
    });
    this.#setupPhaseTimer();
  }

  #setupPhaseTimer() {
    clearInterval(this.#roundTimerId);
    if (this.#difficulty.timeLimit === null) {
      this.#roundDurationMs = 0;
      this.#bus.publish(CORE_CODE_EVENTS.ON_TIMER_TICK, {
        unlimited: true,
        remainingMs: 0,
        totalMs: 0,
        ratio: 1
      });
      return;
    }
    this.#roundDurationMs = this.#difficulty.timeLimit * 1000;
    this.#roundStartTime = Date.now();
    this.#startTimer();
  }

  #startTimer() {
    clearInterval(this.#roundTimerId);
    this.#emitTimerTick();
    this.#roundTimerId = setInterval(() => {
      const remainingMs = this.#emitTimerTick();
      if (remainingMs <= 0) this.#handleTimeout();
    }, this.#config.TIMER_INTERVAL_MS);
  }

  #emitTimerTick() {
    const elapsed = Date.now() - this.#roundStartTime;
    const remainingMs = Math.max(0, this.#roundDurationMs - elapsed);
    const ratio = this.#roundDurationMs > 0 ? remainingMs / this.#roundDurationMs : 1;
    this.#bus.publish(CORE_CODE_EVENTS.ON_TIMER_TICK, {
      unlimited: false,
      remainingMs,
      totalMs: this.#roundDurationMs,
      ratio
    });
    return remainingMs;
  }

  #handlePatchSubmission(optionId) {
    if (this.#state !== CORE_CODE_STATES.PLAYING || this.#isTransitioning || this.#isPaused) return;
    const algorithm = this.#queue[this.#phaseIndex];
    const chosen = this.#currentOptions.find((opt) => opt.id === optionId);
    if (!algorithm || !chosen) return;

    clearInterval(this.#roundTimerId);
    this.#isTransitioning = true;

    if (chosen.isCorrect) {
      this.#processCorrectPatch(algorithm, chosen);
    } else {
      this.#processWrongPatch(algorithm, chosen);
    }
  }

  #processCorrectPatch(algorithm, option) {
    const speedBonus = this.#computeSpeedBonus();
    const pointsGained = this.#config.BASE_PATCH_POINTS + speedBonus;

    this.#score += pointsGained;
    this.#stats.correct += 1;
    this.#stats.patchesCompiled += 1;
    this.#stats.streak += 1;
    this.#stats.bestStreak = Math.max(this.#stats.bestStreak, this.#stats.streak);

    this.#applyTempDelta(-this.#difficulty.correctCooling);
    this.#publishScore(pointsGained);

    this.#lastFeedback = { type: 'correct', option };
    this.#bus.publish(CORE_CODE_EVENTS.ON_PATCH_CORRECT, {
      algorithm,
      option,
      pointsGained,
      streak: this.#stats.streak
    });

    this.#pendingTimeoutId = setTimeout(() => {
      this.#phaseIndex += 1;
      if (this.#phaseIndex >= this.#queue.length) {
        this.#triggerVictory();
      } else {
        this.#loadPhase();
      }
    }, this.#config.SUCCESS_SIM_DELAY_MS);
  }

  #processWrongPatch(algorithm, chosenOption) {
    this.#stats.wrong += 1;
    this.#stats.streak = 0;

    this.#applyTempDelta(this.#difficulty.errorPenalty);
    const correctOption = this.#currentOptions.find((opt) => opt.isCorrect);
    this.#lastFeedback = { type: 'wrong', option: chosenOption };

    this.#bus.publish(CORE_CODE_EVENTS.ON_PATCH_WRONG, {
      algorithm,
      selectedOption: chosenOption,
      correctOption,
      bugType: chosenOption.bugType || 'infinite_loop'
    });

    if (this.#checkDefeat()) return;
    this.#queueRetryAfterBug();
  }

  #handleTimeout() {
    if (this.#state !== CORE_CODE_STATES.PLAYING || this.#isTransitioning) return;
    clearInterval(this.#roundTimerId);
    this.#isTransitioning = true;

    this.#stats.wrong += 1;
    this.#stats.streak = 0;
    this.#applyTempDelta(this.#difficulty.errorPenalty);

    const algorithm = this.#queue[this.#phaseIndex];
    const correctOption = this.#currentOptions.find((opt) => opt.isCorrect);
    this.#lastFeedback = { type: 'timeout', option: null };

    this.#bus.publish(CORE_CODE_EVENTS.ON_PHASE_TIMEOUT, {
      algorithm,
      correctOption,
      bugType: 'infinite_loop'
    });

    if (this.#checkDefeat()) return;
    this.#queueRetryAfterBug();
  }

  #queueRetryAfterBug() {
    clearTimeout(this.#pendingTimeoutId);
    this.#pendingTimeoutId = setTimeout(() => {
      this.#loadPhase();
    }, this.#config.BUG_SIM_DELAY_MS);
  }

  #applyTempDelta(delta) {
    const clamped = Math.max(0, Math.min(this.#config.MAX_TEMP, this.#temperature + delta));
    const nextCritical = clamped >= this.#config.CRITICAL_THRESHOLD;
    const criticalChanged = nextCritical !== this.#isCritical;

    this.#temperature = clamped;
    this.#isCritical = nextCritical;
    this.#publishTemp();

    if (criticalChanged) {
      this.#bus.publish(CORE_CODE_EVENTS.ON_CRITICAL_CHANGED, {
        isCritical: this.#isCritical,
        temperature: this.#temperature
      });
    }
  }

  #triggerVictory() {
    this.#clearTimers();
    this.#setState(CORE_CODE_STATES.VICTORY);
    const payload = {
      score: this.#score,
      temperature: this.#temperature,
      stats: { ...this.#stats },
      difficulty: this.#difficulty
    };
    this.#lastEndgame = { isVictory: true, payload };
    this.#bus.publish(CORE_CODE_EVENTS.ON_VICTORY, payload);
  }

  #checkDefeat() {
    if (this.#temperature < this.#config.MAX_TEMP) return false;
    this.#clearTimers();
    this.#setState(CORE_CODE_STATES.DEFEAT);
    const payload = {
      score: this.#score,
      temperature: this.#temperature,
      stats: { ...this.#stats },
      difficulty: this.#difficulty
    };
    this.#lastEndgame = { isVictory: false, payload };
    this.#bus.publish(CORE_CODE_EVENTS.ON_DEFEAT, payload);
    return true;
  }

  #computeSpeedBonus() {
    if (this.#difficulty.timeLimit === null) {
      return Math.min(this.#config.MAX_SPEED_BONUS, this.#stats.streak * 20);
    }
    const elapsed = Date.now() - this.#roundStartTime;
    const ratio = Math.max(0, this.#roundDurationMs - elapsed) / this.#roundDurationMs;
    return Math.round(ratio * this.#config.MAX_SPEED_BONUS);
  }

  #resetMetrics() {
    this.#clearTimers();
    this.#temperature = this.#config.INITIAL_TEMP;
    this.#score = 0;
    this.#phaseIndex = 0;
    this.#queue = [];
    this.#currentOptions = [];
    this.#isPaused = false;
    this.#isTransitioning = false;
    this.#lastFeedback = null;
    this.#lastEndgame = null;
    this.#stats = { correct: 0, wrong: 0, streak: 0, bestStreak: 0, patchesCompiled: 0 };

    if (this.#isCritical) {
      this.#isCritical = false;
      this.#bus.publish(CORE_CODE_EVENTS.ON_CRITICAL_CHANGED, {
        isCritical: false,
        temperature: this.#temperature
      });
    }
  }

  #publishTemp() {
    this.#bus.publish(CORE_CODE_EVENTS.ON_TEMP_CHANGED, {
      temperature: this.#temperature,
      isCritical: this.#isCritical
    });
  }

  #publishScore(delta) {
    this.#bus.publish(CORE_CODE_EVENTS.ON_SCORE_CHANGED, {
      score: this.#score,
      delta,
      streak: this.#stats.streak
    });
  }

  #setState(nextState) {
    this.#state = nextState;
    this.#bus.publish(CORE_CODE_EVENTS.ON_STATE_CHANGED, {
      state: this.#state,
      difficulty: this.#difficulty
    });
  }

  #shuffle(items) {
    for (let i = items.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  #clearTimers() {
    clearInterval(this.#roundTimerId);
    clearTimeout(this.#pendingTimeoutId);
    this.#roundTimerId = null;
    this.#pendingTimeoutId = null;
  }
}
