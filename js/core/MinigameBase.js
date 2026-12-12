import { SceneBase } from './SceneBase.js';

export class MinigameBase extends SceneBase {
  #config;
  #storage = null;

  constructor(config = {}) {
    super();
    if (new.target === MinigameBase) {
      throw new Error('MinigameBase is abstract and cannot be instantiated directly.');
    }
    this.#config = Object.freeze({ ...config });
  }

  getConfig() {
    return this.#config;
  }

  bindProgressStorage(storage) {
    this.#storage = storage;
  }

  pause() {
    // Optional pause hook for platform overlays
  }

  resume() {
    // Optional resume hook for platform overlays
  }

  reportProgress(result) {
    if (!this.#storage || !this.#config.id) return null;
    return this.#storage.saveSectorResult(this.#config.id, result);
  }
}
