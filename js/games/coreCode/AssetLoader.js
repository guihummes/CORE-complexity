export class AssetLoader {
  #manifest;
  #images = new Map();
  #aborted = false;

  constructor({ manifest }) {
    this.#manifest = manifest || {};
  }

  async loadAll() {
    const entries = Object.entries(this.#manifest);
    const jobs = entries.map(([key, config]) => this.#loadEntry(key, config));
    await Promise.all(jobs);
    return this.#images;
  }

  getImage(key) {
    return this.#images.get(key) || null;
  }

  destroy() {
    this.#aborted = true;
    this.#images.clear();
  }

  #loadEntry(key, config) {
    if (!config || !config.enabled || !config.src) {
      this.#images.set(key, null);
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        if (!this.#aborted) this.#images.set(key, img);
        resolve(img);
      };
      img.onerror = () => {
        if (!this.#aborted) this.#images.set(key, null);
        resolve(null);
      };
      img.src = encodeURI(config.src);
    });
  }
}
