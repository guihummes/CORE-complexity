import { EventBus } from './EventBus.js';
import { SceneBase } from './SceneBase.js';

export class SceneManager {
  #containerEl;
  #clearContainer;
  #registry;
  #hubFactory;
  #audio;
  #i18n;
  #storage;
  #onRouteChange;

  #activeScene = null;
  #activeBus = null;
  #detachAudioBus = null;

  constructor({
    containerEl,
    clearContainer,
    registry,
    hubFactory,
    audio,
    i18n,
    storage,
    onRouteChange
  }) {
    this.#containerEl = containerEl;
    this.#clearContainer = clearContainer;
    this.#registry = registry;
    this.#hubFactory = hubFactory;
    this.#audio = audio;
    this.#i18n = i18n;
    this.#storage = storage;
    this.#onRouteChange = onRouteChange;
  }

  goToHub() {
    const hubScene = this.#hubFactory();
    this.#transitionTo(hubScene, { isHub: true, sector: null });
  }

  openSector(sectorId) {
    const descriptor = this.#registry.getById(sectorId);
    const scene = this.#registry.createInstance(sectorId);
    if (!scene) return false;
    this.#transitionTo(scene, { isHub: false, sector: descriptor });
    return true;
  }

  handleLocaleChange(lang) {
    if (this.#activeScene) {
      this.#activeScene.onLocaleChange(lang);
    }
  }

  handleKeyDown(event) {
    if (this.#activeScene) {
      this.#activeScene.onKeyDown(event);
    }
  }

  #transitionTo(nextScene, routeInfo) {
    if (!(nextScene instanceof SceneBase)) {
      throw new Error('SceneManager only mounts instances extending SceneBase.');
    }

    this.#teardownActiveScene();

    const scopedBus = new EventBus();
    this.#activeBus = scopedBus;
    this.#detachAudioBus = this.#audio.attachSceneBus(scopedBus);
    this.#activeScene = nextScene;

    const services = this.#createScopedServices(scopedBus);
    if (typeof this.#onRouteChange === 'function') {
      this.#onRouteChange(routeInfo);
    }
    nextScene.mount(this.#containerEl, services);
  }

  #teardownActiveScene() {
    if (this.#activeScene) {
      this.#activeScene.unmount();
      this.#activeScene = null;
    }
    if (this.#detachAudioBus) {
      this.#detachAudioBus();
      this.#detachAudioBus = null;
    }
    if (this.#activeBus) {
      this.#activeBus.clear();
      this.#activeBus = null;
    }
    this.#audio.stopMusic();
    if (typeof this.#clearContainer === 'function') {
      this.#clearContainer();
    }
  }

  #createScopedServices(scopedBus) {
    return Object.freeze({
      bus: scopedBus,
      audio: this.#audio.createFacade(),
      i18n: this.#i18n.createFacade(),
      storage: this.#storage.createFacade(),
      navigation: Object.freeze({
        goToHub: () => this.goToHub(),
        openSector: (sectorId) => this.openSector(sectorId)
      })
    });
  }
}
