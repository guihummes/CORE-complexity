export const EVENTS = Object.freeze({
  // User actions (UI -> Core / Audio)
  ACTION_SELECT_DIFFICULTY: 'ACTION_SELECT_DIFFICULTY',
  ACTION_ADVANCE_INTRO: 'ACTION_ADVANCE_INTRO',
  ACTION_SKIP_INTRO: 'ACTION_SKIP_INTRO',
  ACTION_SUBMIT_ANSWER: 'ACTION_SUBMIT_ANSWER',
  ACTION_RESTART_GAME: 'ACTION_RESTART_GAME',
  ACTION_OPEN_DIFFICULTY: 'ACTION_OPEN_DIFFICULTY',
  ACTION_TOGGLE_MUTE: 'ACTION_TOGGLE_MUTE',
  ACTION_SET_LANGUAGE: 'ACTION_SET_LANGUAGE',
  ACTION_UNLOCK_AUDIO: 'ACTION_UNLOCK_AUDIO',
  ACTION_UI_HOVER: 'ACTION_UI_HOVER',
  ACTION_UI_CLICK: 'ACTION_UI_CLICK',

  // Core state & gameplay events (Core -> UI / Reactor / Audio)
  ON_STATE_CHANGED: 'ON_STATE_CHANGED',
  ON_TEMP_CHANGED: 'ON_TEMP_CHANGED',
  ON_SCORE_CHANGED: 'ON_SCORE_CHANGED',
  ON_TIMER_TICK: 'ON_TIMER_TICK',
  ON_CHALLENGE_LOADED: 'ON_CHALLENGE_LOADED',
  ON_ANSWER_CORRECT: 'ON_ANSWER_CORRECT',
  ON_ANSWER_WRONG: 'ON_ANSWER_WRONG',
  ON_ROUND_TIMEOUT: 'ON_ROUND_TIMEOUT',
  TRIGGER_MELTDOWN: 'TRIGGER_MELTDOWN',
  EXIT_MELTDOWN: 'EXIT_MELTDOWN',
  ON_DIALOGUE_SHOW: 'ON_DIALOGUE_SHOW',
  ON_FAKEOUT_STARTED: 'ON_FAKEOUT_STARTED',
  ON_FAKEOUT_BEAT_DROP: 'ON_FAKEOUT_BEAT_DROP',
  ON_VICTORY: 'ON_VICTORY',
  ON_DEFEAT: 'ON_DEFEAT',

  // System feedback events
  ON_MUTE_CHANGED: 'ON_MUTE_CHANGED',
  ON_LANGUAGE_CHANGED: 'ON_LANGUAGE_CHANGED',
  ON_TYPING_CHAR: 'ON_TYPING_CHAR',
  ON_DIALOGUE_COMPLETE: 'ON_DIALOGUE_COMPLETE'
});

export class EventBus {
  #listeners = new Map();

  subscribe(eventName, handler) {
    if (!this.#listeners.has(eventName)) {
      this.#listeners.set(eventName, new Set());
    }
    this.#listeners.get(eventName).add(handler);
    return () => this.unsubscribe(eventName, handler);
  }

  unsubscribe(eventName, handler) {
    const handlers = this.#listeners.get(eventName);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  publish(eventName, payload = {}) {
    const handlers = this.#listeners.get(eventName);
    if (!handlers) return;
    handlers.forEach((handler) => handler(payload));
  }
}
