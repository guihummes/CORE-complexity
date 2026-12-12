export class MinigameRegistry {
  #sectors = new Map();

  register(descriptor) {
    if (!descriptor || !descriptor.id) {
      throw new Error('Sector descriptor must include a valid id.');
    }
    this.#sectors.set(descriptor.id, Object.freeze({ ...descriptor }));
  }

  registerAll(descriptors = []) {
    descriptors.forEach((item) => this.register(item));
  }

  getAll() {
    return Array.from(this.#sectors.values());
  }

  getById(id) {
    return this.#sectors.get(id) || null;
  }

  createInstance(id) {
    const descriptor = this.getById(id);
    if (!descriptor || descriptor.status !== 'ready' || typeof descriptor.factory !== 'function') {
      return null;
    }
    return descriptor.factory(descriptor);
  }
}
