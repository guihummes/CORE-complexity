import { EVENTS } from '../../core/EventBus.js';
import { MinigameBase } from '../../core/MinigameBase.js';
import { AssetLoader } from './AssetLoader.js';
import { CORE_CODE_EVENTS, CoreCodeEngine } from './CoreCodeEngine.js';
import { CoreCodeUI } from './CoreCodeUI.js';
import { EffectsView } from './EffectsView.js';
import { GraphSimView } from './GraphSimView.js';
import { CORE_CODE_ALGORITHMS } from './data/algorithms.js';
import { CORE_CODE_ASSETS } from './data/assets.js';
import { CORE_CODE_AUDIO } from './data/audioConfig.js';
import { CORE_CODE_CONFIG, CORE_CODE_DIFFICULTIES } from './data/difficulties.js';
import { CORE_CODE_LOCALES, CORE_CODE_NAMESPACE } from './data/locales.js';

export class CoreCodeScene extends MinigameBase {
  #containerEl = null;
  #services = null;
  #assetLoader = null;
  #engine = null;
  #ui = null;
  #effectsView = null;
  #graphView = null;
  #customBgm = null;

  constructor(config) {
    super(config);
  }

  mount(containerEl, services) {
    this.#containerEl = containerEl;
    this.#services = services;
    this.bindProgressStorage(services.storage);
    services.i18n.registerNamespace(CORE_CODE_NAMESPACE, CORE_CODE_LOCALES);

    this.#assetLoader = new AssetLoader({ manifest: CORE_CODE_ASSETS });
    this.#assetLoader.loadAll();

    this.#ui = new CoreCodeUI({
      bus: services.bus,
      i18n: services.i18n,
      audio: services.audio,
      navigation: services.navigation,
      difficulties: CORE_CODE_DIFFICULTIES,
      containerEl
    });

    this.#effectsView = new EffectsView({
      bus: services.bus,
      canvas: containerEl.querySelector('#cc-effects-canvas'),
      assetLoader: this.#assetLoader
    });

    this.#graphView = new GraphSimView({
      bus: services.bus,
      canvas: containerEl.querySelector('#cc-graph-canvas'),
      assetLoader: this.#assetLoader
    });

    this.#engine = new CoreCodeEngine({
      bus: services.bus,
      algorithms: CORE_CODE_ALGORITHMS,
      difficulties: CORE_CODE_DIFFICULTIES,
      config: CORE_CODE_CONFIG
    });

    this.#bindAudioAndProgress(services.bus);
    this.#effectsView.start();
    this.#graphView.start();
    this.#engine.init();
  }

  unmount() {
    this.#stopCustomBgm();
    if (this.#engine) { this.#engine.destroy(); this.#engine = null; }
    if (this.#graphView) { this.#graphView.destroy(); this.#graphView = null; }
    if (this.#effectsView) { this.#effectsView.destroy(); this.#effectsView = null; }
    if (this.#ui) { this.#ui.destroy(); this.#ui = null; }
    if (this.#assetLoader) { this.#assetLoader.destroy(); this.#assetLoader = null; }
    if (this.#containerEl) {
      this.#containerEl.innerHTML = '';
      this.#containerEl = null;
    }
    this.#services = null;
  }

  onLocaleChange() {
    if (this.#ui && this.#engine) {
      this.#ui.refreshLocale(this.#engine.getSnapshot());
    }
  }

  onKeyDown(event) {
    if (this.#ui) this.#ui.handleKeyDown(event);
  }

  pause() {
    if (this.#engine) this.#engine.pause();
  }

  resume() {
    if (this.#engine) this.#engine.resume();
  }

  #bindAudioAndProgress(bus) {
    bus.subscribe(CORE_CODE_EVENTS.ACTION_SELECT_DIFFICULTY, () => {
      bus.publish(EVENTS.ACTION_SELECT_DIFFICULTY);
      this.#playCustomBgm(CORE_CODE_AUDIO.bgmNormal);
    });
    bus.subscribe(CORE_CODE_EVENTS.ON_PHASE_LOADED, () => {
      bus.publish(EVENTS.ON_CHALLENGE_LOADED);
    });
    bus.subscribe(CORE_CODE_EVENTS.ON_PATCH_CORRECT, ({ streak }) => {
      this.#playOptionalSfx(CORE_CODE_AUDIO.sfx.patchSuccess, () => {
        bus.publish(EVENTS.ON_ANSWER_CORRECT, { streak });
      });
    });
    bus.subscribe(CORE_CODE_EVENTS.ON_PATCH_WRONG, () => {
      this.#playOptionalSfx(CORE_CODE_AUDIO.sfx.bugShock, () => {
        bus.publish(EVENTS.ON_ANSWER_WRONG);
      });
    });
    bus.subscribe(CORE_CODE_EVENTS.ON_PHASE_TIMEOUT, () => {
      bus.publish(EVENTS.ON_ROUND_TIMEOUT);
    });
    bus.subscribe(CORE_CODE_EVENTS.ON_CRITICAL_CHANGED, ({ isCritical }) => {
      this.#playCustomBgm(isCritical ? CORE_CODE_AUDIO.bgmCritical : CORE_CODE_AUDIO.bgmNormal);
      bus.publish(isCritical ? EVENTS.TRIGGER_MELTDOWN : EVENTS.EXIT_MELTDOWN);
    });
    bus.subscribe(CORE_CODE_EVENTS.ON_VICTORY, (payload) => {
      this.#stopCustomBgm();
      this.#playOptionalSfx(CORE_CODE_AUDIO.sfx.compileVictory, () => bus.publish(EVENTS.ON_VICTORY));
      this.#saveResult(true, payload);
    });
    bus.subscribe(CORE_CODE_EVENTS.ON_DEFEAT, (payload) => {
      this.#stopCustomBgm();
      bus.publish(EVENTS.ON_DEFEAT);
      this.#saveResult(false, payload);
    });
  }

  #playCustomBgm(trackCfg) {
    this.#stopCustomBgm();
    if (!trackCfg || !trackCfg.enabled || !trackCfg.src) return;
    const audio = new Audio(encodeURI(trackCfg.src));
    audio.loop = true;
    audio.volume = CORE_CODE_AUDIO.bgmVolume;
    audio.muted = this.#services.audio.isMuted();
    const p = audio.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
    this.#customBgm = audio;
  }

  #stopCustomBgm() {
    if (!this.#customBgm) return;
    this.#customBgm.pause();
    this.#customBgm.currentTime = 0;
    this.#customBgm = null;
  }

  #playOptionalSfx(sfxCfg, fallbackFn) {
    if (!sfxCfg || !sfxCfg.enabled || !sfxCfg.src) {
      fallbackFn();
      return;
    }
    if (this.#services.audio.isMuted()) return;
    const sfx = new Audio(encodeURI(sfxCfg.src));
    sfx.volume = 0.85;
    sfx.play().catch(() => fallbackFn());
  }

  #saveResult(isVictory, { score, stats }) {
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
