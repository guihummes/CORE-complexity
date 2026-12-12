export class SceneBase {
  constructor() {
    if (new.target === SceneBase) {
      throw new Error('SceneBase is abstract and cannot be instantiated directly.');
    }
  }

  mount(_containerEl, _services) {
    throw new Error(`${this.constructor.name} must implement mount(containerEl, services).`);
  }

  unmount() {
    throw new Error(`${this.constructor.name} must implement unmount().`);
  }

  onLocaleChange(_lang) {
    throw new Error(`${this.constructor.name} must implement onLocaleChange(lang).`);
  }

  onKeyDown(_event) {
    // Optional keyboard hook delegated by ShellUI -> SceneManager
  }
}
