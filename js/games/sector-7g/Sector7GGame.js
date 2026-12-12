import { EVENTS } from '../../core/EventBus.js';
import { MinigameBase } from '../../core/MinigameBase.js';
import { ALGORITHMS, COMPLEXITY_OPTIONS } from './data/algorithms.js';
import { DIALOGUES } from './data/dialogues.js';
import { DIFFICULTIES, GAME_CONFIG } from './data/difficulties.js';
import { SECTOR_7G_TEXTS } from './data/locales.js';
import { ReactorView } from './ReactorView.js';
import { Sector7GEngine } from './Sector7GEngine.js';
import { Sector7GUI } from './Sector7GUI.js';
import { renderSector7GTemplate } from './template.js';

export class Sector7GGame extends MinigameBase {
  #containerEl = null;
  #engine = null;
  #view = null;
  #ui = null;

  constructor(config) {
    super(config);
  }

  mount(containerEl, services) {
    this.#containerEl = containerEl;
    this.bindProgressStorage(services.storage);
    containerEl.innerHTML = renderSector7GTemplate();

    const defaultLanguage = services.i18n.getLang();
    const canvas = containerEl.querySelector('#reactor-canvas');

    this.#view = new ReactorView({
      eventBus: services.bus,
      canvas
    });

    this.#ui = new Sector7GUI({
      eventBus: services.bus,
      audio: services.audio,
      complexityOptions: COMPLEXITY_OPTIONS,
      difficulties: DIFFICULTIES,
      uiTexts: SECTOR_7G_TEXTS,
      containerEl,
      defaultLanguage
    });

    this.#engine = new Sector7GEngine({
      eventBus: services.bus,
      algorithms: ALGORITHMS,
      difficulties: DIFFICULTIES,
      dialogues: DIALOGUES,
      config: GAME_CONFIG,
      defaultLanguage
    });

    this.#bindProgressReporting(services.bus);
    this.#view.start();
    this.#engine.init();
  }

  unmount() {
    if (this.#engine) {
      this.#engine.destroy();
      this.#engine = null;
    }
    if (this.#view) {
      this.#view.destroy();
      this.#view = null;
    }
    if (this.#ui) {
      this.#ui.destroy();
      this.#ui = null;
    }
    if (this.#containerEl) {
      this.#containerEl.innerHTML = '';
      this.#containerEl = null;
    }
  }

  onLocaleChange(lang) {
    if (this.#engine) {
      this.#engine.setLanguage(lang);
    }
  }

  onKeyDown(event) {
    if (this.#ui) {
      this.#ui.handleKeyDown(event);
    }
  }

  pause() {
    if (this.#engine) this.#engine.pause();
  }

  resume() {
    if (this.#engine) this.#engine.resume();
  }

  #bindProgressReporting(bus) {
    bus.subscribe(EVENTS.ON_VICTORY, (payload) => this.#recordResult(true, payload));
    bus.subscribe(EVENTS.ON_DEFEAT, (payload) => this.#recordResult(false, payload));
  }

  #recordResult(isVictory, { score, stats }) {
    const total = stats.correct + stats.wrong;
    const accuracy = total > 0 ? Math.round((stats.correct / total) * 100) : 0;
    this.reportProgress({
      isVictory,
      score,
      accuracy,
      bestStreak: stats.bestStreak
    });
  }
}
