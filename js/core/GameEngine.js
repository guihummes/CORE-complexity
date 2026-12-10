import { EVENTS } from './EventBus.js';

export const GAME_STATES = Object.freeze({
  SELECT_DIFFICULTY: 'SELECT_DIFFICULTY',
  INTRO: 'INTRO',
  FAKEOUT: 'FAKEOUT',
  PLAYING: 'PLAYING',
  VICTORY: 'VICTORY',
  DEFEAT: 'DEFEAT'
});

export class GameEngine {
  #eventBus;
  #algorithms;
  #difficulties;
  #dialogues;
  #config;

  #state = GAME_STATES.SELECT_DIFFICULTY;
  #language = 'pt';
  #difficulty = null;
  #temperature = 45;
  #score = 0;
  #isMeltdown = false;
  #introIndex = 0;
  #deck = [];
  #currentChallenge = null;
  #lastChallengeId = null;
  #lastDialogue = null;
  #lastEndgame = null;

  #roundTimerId = null;
  #pendingTimeoutId = null;
  #roundStartTime = 0;
  #roundDurationMs = 6000;
  #isTransitioning = false;
  #awaitingFakeoutTyping = false;

  #stats = { correct: 0, wrong: 0, streak: 0, bestStreak: 0 };

  constructor({ eventBus, algorithms, difficulties, dialogues, config, defaultLanguage = 'pt' }) {
    this.#eventBus = eventBus;
    this.#algorithms = algorithms;
    this.#difficulties = difficulties;
    this.#dialogues = dialogues;
    this.#config = config;
    this.#language = defaultLanguage;
    this.#difficulty = difficulties[1] || difficulties[0];
    this.#bindEvents();
  }

  init() {
    this.#resetMetrics();
    this.#setState(GAME_STATES.SELECT_DIFFICULTY);
    this.#eventBus.publish(EVENTS.ON_LANGUAGE_CHANGED, {
      language: this.#language,
      state: this.#state,
      difficulty: this.#difficulty,
      challenge: this.#currentChallenge,
      temperature: this.#temperature,
      isMeltdown: this.#isMeltdown,
      endgame: this.#lastEndgame
    });
    this.#publishTemperature();
    this.#publishScore(0);
    this.#publishDialogue({
      ...this.#dialogues.standby,
      controls: null
    });
  }

  #bindEvents() {
    const bus = this.#eventBus;
    bus.subscribe(EVENTS.ACTION_SELECT_DIFFICULTY, ({ difficultyId, skipIntro }) => {
      this.#handleSelectDifficulty(difficultyId, Boolean(skipIntro));
    });
    bus.subscribe(EVENTS.ACTION_ADVANCE_INTRO, () => this.#handleAdvanceIntro());
    bus.subscribe(EVENTS.ACTION_SKIP_INTRO, () => this.#startFakeout());
    bus.subscribe(EVENTS.ACTION_SUBMIT_ANSWER, ({ complexity }) => {
      this.#handleSubmitAnswer(complexity);
    });
    bus.subscribe(EVENTS.ACTION_RESTART_GAME, () => this.#restartDirect());
    bus.subscribe(EVENTS.ACTION_OPEN_DIFFICULTY, () => this.init());
    bus.subscribe(EVENTS.ACTION_SET_LANGUAGE, ({ language }) => this.#handleSetLanguage(language));
    bus.subscribe(EVENTS.ON_DIALOGUE_COMPLETE, () => this.#handleDialogueComplete());
  }

  #handleSetLanguage(language) {
    if (!language || language === this.#language) return;
    this.#language = language;
    this.#eventBus.publish(EVENTS.ON_LANGUAGE_CHANGED, {
      language: this.#language,
      state: this.#state,
      difficulty: this.#difficulty,
      challenge: this.#currentChallenge,
      temperature: this.#temperature,
      isMeltdown: this.#isMeltdown,
      endgame: this.#lastEndgame
    });
    if (this.#lastDialogue) {
      this.#publishDialogue(this.#lastDialogue, true);
    }
  }

  #handleSelectDifficulty(difficultyId, skipIntro) {
    const found = this.#difficulties.find((item) => item.id === difficultyId);
    if (!found) return;
    this.#difficulty = found;
    this.#resetMetrics();
    this.#publishTemperature();
    this.#publishScore(0);

    if (skipIntro) {
      this.#startPlayingImmediately();
      return;
    }
    this.#startIntro();
  }

  #startIntro() {
    this.#clearTimers();
    this.#introIndex = 0;
    this.#setState(GAME_STATES.INTRO);
    this.#showCurrentIntroStep();
  }

  #showCurrentIntroStep() {
    const step = this.#dialogues.intro[this.#introIndex];
    const isFinalStep = this.#introIndex === this.#dialogues.intro.length - 1;
    this.#publishDialogue({
      text: step.text,
      mood: step.mood,
      controls: {
        type: 'intro',
        buttonLabel: step.buttonLabel,
        isReadyPrompt: isFinalStep,
        stepIndex: this.#introIndex + 1,
        totalSteps: this.#dialogues.intro.length
      }
    });
  }

  #handleAdvanceIntro() {
    if (this.#state !== GAME_STATES.INTRO) return;
    const isLast = this.#introIndex >= this.#dialogues.intro.length - 1;
    if (isLast) {
      this.#startFakeout();
      return;
    }
    this.#introIndex += 1;
    this.#showCurrentIntroStep();
  }

  #startFakeout() {
    this.#clearTimers();
    this.#setState(GAME_STATES.FAKEOUT);
    this.#awaitingFakeoutTyping = true;
    this.#eventBus.publish(EVENTS.ON_FAKEOUT_STARTED);
    this.#publishDialogue({
      ...this.#dialogues.fakeoutBeforeDrop,
      controls: null
    });
    this.#pendingTimeoutId = setTimeout(() => {
      if (this.#awaitingFakeoutTyping) {
        this.#scheduleBeatDrop();
      }
    }, this.#config.FAKEOUT_TYPING_ESTIMATE_MS);
  }

  #handleDialogueComplete() {
    if (this.#state === GAME_STATES.FAKEOUT && this.#awaitingFakeoutTyping) {
      this.#scheduleBeatDrop();
    }
  }

  #scheduleBeatDrop() {
    this.#awaitingFakeoutTyping = false;
    clearTimeout(this.#pendingTimeoutId);
    this.#pendingTimeoutId = setTimeout(() => {
      this.#executeBeatDrop();
    }, this.#config.FAKEOUT_PAUSE_MS);
  }

  #executeBeatDrop() {
    this.#eventBus.publish(EVENTS.ON_FAKEOUT_BEAT_DROP, {
      difficulty: this.#difficulty
    });
    this.#publishDialogue({
      ...this.#dialogues.fakeoutAfterDrop,
      controls: null
    });
    clearTimeout(this.#pendingTimeoutId);
    this.#pendingTimeoutId = setTimeout(() => {
      this.#setState(GAME_STATES.PLAYING);
      this.#loadNextChallenge();
    }, this.#config.FIRST_CHALLENGE_DELAY_MS);
  }

  #startPlayingImmediately() {
    this.#clearTimers();
    this.#setState(GAME_STATES.FAKEOUT);
    this.#eventBus.publish(EVENTS.ON_FAKEOUT_BEAT_DROP, {
      difficulty: this.#difficulty
    });
    this.#publishDialogue({
      ...this.#dialogues.fakeoutAfterDrop,
      controls: null
    });
    clearTimeout(this.#pendingTimeoutId);
    this.#pendingTimeoutId = setTimeout(() => {
      this.#setState(GAME_STATES.PLAYING);
      this.#loadNextChallenge();
    }, 900);
  }

  #restartDirect() {
    this.#resetMetrics();
    this.#publishTemperature();
    this.#publishScore(0);
    this.#startPlayingImmediately();
  }

  #loadNextChallenge() {
    if (this.#state !== GAME_STATES.PLAYING) return;
    this.#isTransitioning = false;
    this.#currentChallenge = this.#drawFromDeck();
    this.#roundDurationMs = this.#difficulty.timeLimit * 1000;
    this.#roundStartTime = Date.now();

    this.#eventBus.publish(EVENTS.ON_CHALLENGE_LOADED, {
      challenge: this.#currentChallenge,
      durationMs: this.#roundDurationMs
    });
    this.#startRoundTimer();
  }

  #startRoundTimer() {
    clearInterval(this.#roundTimerId);
    this.#eventBus.publish(EVENTS.ON_TIMER_TICK, {
      remainingMs: this.#roundDurationMs,
      totalMs: this.#roundDurationMs,
      ratio: 1
    });

    this.#roundTimerId = setInterval(() => {
      const elapsed = Date.now() - this.#roundStartTime;
      const remainingMs = Math.max(0, this.#roundDurationMs - elapsed);
      const ratio = remainingMs / this.#roundDurationMs;

      this.#eventBus.publish(EVENTS.ON_TIMER_TICK, {
        remainingMs,
        totalMs: this.#roundDurationMs,
        ratio
      });

      if (remainingMs <= 0) {
        this.#handleTimeout();
      }
    }, this.#config.TIMER_INTERVAL_MS);
  }

  #handleSubmitAnswer(complexity) {
    if (this.#state !== GAME_STATES.PLAYING || this.#isTransitioning) return;
    if (!this.#currentChallenge) return;

    clearInterval(this.#roundTimerId);
    this.#isTransitioning = true;

    const isCorrect = complexity === this.#currentChallenge.complexity;
    if (isCorrect) {
      this.#processCorrectAnswer(complexity);
    } else {
      this.#processWrongAnswer(complexity);
    }
  }

  #processCorrectAnswer(selectedComplexity) {
    const remainingRatio = this.#getRemainingRatio();
    const speedBonus = Math.round(remainingRatio * this.#config.MAX_SPEED_BONUS);
    const pointsGained = this.#config.BASE_CORRECT_POINTS + speedBonus;

    this.#score += pointsGained;
    this.#stats.correct += 1;
    this.#stats.streak += 1;
    this.#stats.bestStreak = Math.max(this.#stats.bestStreak, this.#stats.streak);

    const wasMeltdown = this.#isMeltdown;
    this.#applyTemperatureDelta(-this.#difficulty.correctCooling);
    this.#publishScore(pointsGained);

    this.#eventBus.publish(EVENTS.ON_ANSWER_CORRECT, {
      selectedComplexity,
      pointsGained,
      speedBonus,
      streak: this.#stats.streak
    });

    if (this.#checkVictory()) return;

    const pool = wasMeltdown
      ? this.#dialogues.correctMeltdown
      : this.#dialogues.correctNormal;
    this.#publishDialogue({ ...this.#pickRandom(pool), controls: null });
    this.#queueNextChallenge();
  }

  #processWrongAnswer(selectedComplexity) {
    this.#stats.wrong += 1;
    this.#stats.streak = 0;

    this.#applyTemperatureDelta(this.#difficulty.errorPenalty);
    this.#eventBus.publish(EVENTS.ON_ANSWER_WRONG, {
      selectedComplexity,
      expectedComplexity: this.#currentChallenge.complexity
    });

    if (this.#checkDefeat()) return;

    const pool = this.#isMeltdown
      ? this.#dialogues.wrongMeltdown
      : this.#dialogues.wrongNormal;
    this.#publishDialogue({ ...this.#pickRandom(pool), controls: null });
    this.#queueNextChallenge(this.#config.WRONG_FEEDBACK_DELAY_MS);
  }

  #handleTimeout() {
    if (this.#state !== GAME_STATES.PLAYING || this.#isTransitioning) return;
    clearInterval(this.#roundTimerId);
    this.#isTransitioning = true;

    this.#stats.wrong += 1;
    this.#stats.streak = 0;

    this.#applyTemperatureDelta(this.#difficulty.errorPenalty);
    this.#eventBus.publish(EVENTS.ON_ROUND_TIMEOUT, {
      expectedComplexity: this.#currentChallenge.complexity
    });

    if (this.#checkDefeat()) return;

    const pool = this.#isMeltdown
      ? this.#dialogues.wrongMeltdown
      : this.#dialogues.timeoutNormal;
    this.#publishDialogue({ ...this.#pickRandom(pool), controls: null });
    this.#queueNextChallenge(this.#config.WRONG_FEEDBACK_DELAY_MS);
  }

  #queueNextChallenge(delayMs = this.#config.ROUND_FEEDBACK_DELAY_MS) {
    clearTimeout(this.#pendingTimeoutId);
    this.#pendingTimeoutId = setTimeout(() => {
      this.#loadNextChallenge();
    }, delayMs);
  }

  #applyTemperatureDelta(delta) {
    const clamped = Math.max(0, Math.min(100, this.#temperature + delta));
    const enteredMeltdown = !this.#isMeltdown && clamped >= this.#config.MELTDOWN_THRESHOLD;
    const exitedMeltdown = this.#isMeltdown && clamped < this.#config.MELTDOWN_THRESHOLD;

    this.#temperature = clamped;
    this.#publishTemperature();

    if (enteredMeltdown) {
      this.#isMeltdown = true;
      this.#eventBus.publish(EVENTS.TRIGGER_MELTDOWN, { temperature: this.#temperature });
    } else if (exitedMeltdown) {
      this.#isMeltdown = false;
      this.#eventBus.publish(EVENTS.EXIT_MELTDOWN, { temperature: this.#temperature });
    }
  }

  #checkVictory() {
    const reachedScore = this.#score >= this.#config.WIN_SCORE;
    const cooledCore = this.#temperature <= this.#config.WIN_TEMP;
    if (!reachedScore && !cooledCore) return false;

    this.#clearTimers();
    if (this.#isMeltdown) {
      this.#isMeltdown = false;
      this.#eventBus.publish(EVENTS.EXIT_MELTDOWN, { temperature: this.#temperature });
    }
    this.#setState(GAME_STATES.VICTORY);
    const payload = {
      score: this.#score,
      temperature: this.#temperature,
      reason: cooledCore ? 'core_cooled' : 'score_target',
      stats: { ...this.#stats },
      difficulty: this.#difficulty
    };
    this.#lastEndgame = { isVictory: true, payload };
    this.#eventBus.publish(EVENTS.ON_VICTORY, payload);
    this.#publishDialogue({ ...this.#dialogues.victory, controls: null });
    return true;
  }

  #checkDefeat() {
    if (this.#temperature < this.#config.LOSS_TEMP) return false;

    this.#clearTimers();
    this.#setState(GAME_STATES.DEFEAT);
    const payload = {
      score: this.#score,
      temperature: this.#temperature,
      stats: { ...this.#stats },
      difficulty: this.#difficulty
    };
    this.#lastEndgame = { isVictory: false, payload };
    this.#eventBus.publish(EVENTS.ON_DEFEAT, payload);
    this.#publishDialogue({ ...this.#dialogues.defeat, controls: null });
    return true;
  }

  #resetMetrics() {
    this.#clearTimers();
    this.#temperature = this.#config.INITIAL_TEMP;
    this.#score = 0;
    this.#isTransitioning = false;
    this.#awaitingFakeoutTyping = false;
    this.#currentChallenge = null;
    this.#lastEndgame = null;
    this.#deck = [];
    this.#stats = { correct: 0, wrong: 0, streak: 0, bestStreak: 0 };

    if (this.#isMeltdown) {
      this.#isMeltdown = false;
      this.#eventBus.publish(EVENTS.EXIT_MELTDOWN, { temperature: this.#temperature });
    }
  }

  #drawFromDeck() {
    if (this.#deck.length === 0) {
      this.#deck = this.#shuffle([...this.#algorithms]);
      if (this.#deck.length > 1 && this.#deck[0].id === this.#lastChallengeId) {
        const first = this.#deck.shift();
        this.#deck.push(first);
      }
    }
    const next = this.#deck.shift();
    this.#lastChallengeId = next.id;
    return next;
  }

  #shuffle(items) {
    for (let i = items.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  #getRemainingRatio() {
    const elapsed = Date.now() - this.#roundStartTime;
    const remaining = Math.max(0, this.#roundDurationMs - elapsed);
    return remaining / this.#roundDurationMs;
  }

  #computeDisplayDegrees(tempPercent) {
    if (tempPercent <= 20) {
      return Math.round(120 + (tempPercent / 20) * 370);
    }
    if (tempPercent <= 75) {
      const ratio = (tempPercent - 20) / 55;
      return Math.round(490 + Math.pow(ratio, 2.05) * (6870 - 490));
    }
    const ratio = (tempPercent - 75) / 25;
    return Math.round(6870 + ratio * (9570 - 6870));
  }

  #publishTemperature() {
    this.#eventBus.publish(EVENTS.ON_TEMP_CHANGED, {
      temperature: this.#temperature,
      degrees: this.#computeDisplayDegrees(this.#temperature),
      isMeltdown: this.#temperature >= this.#config.MELTDOWN_THRESHOLD
    });
  }

  #publishScore(delta) {
    this.#eventBus.publish(EVENTS.ON_SCORE_CHANGED, {
      score: this.#score,
      delta,
      winScore: this.#config.WIN_SCORE,
      streak: this.#stats.streak
    });
  }

  #publishDialogue(rawPayload, instant = false) {
    this.#lastDialogue = rawPayload;
    const controls = rawPayload.controls
      ? {
          ...rawPayload.controls,
          buttonLabel: this.#localize(rawPayload.controls.buttonLabel)
        }
      : null;
    this.#eventBus.publish(EVENTS.ON_DIALOGUE_SHOW, {
      text: this.#localize(rawPayload.text),
      mood: rawPayload.mood,
      controls,
      instant
    });
  }

  #localize(value) {
    if (value && typeof value === 'object') {
      return value[this.#language] || value.pt || '';
    }
    return value || '';
  }

  #setState(nextState) {
    this.#state = nextState;
    this.#eventBus.publish(EVENTS.ON_STATE_CHANGED, {
      state: this.#state,
      difficulty: this.#difficulty
    });
  }

  #pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  #clearTimers() {
    clearInterval(this.#roundTimerId);
    clearTimeout(this.#pendingTimeoutId);
    this.#roundTimerId = null;
    this.#pendingTimeoutId = null;
  }
}
