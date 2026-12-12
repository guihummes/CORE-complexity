const LANG_STORAGE_KEY = 'core_complexity_lang';

export class LocaleManager {
  #languages;
  #dictionaries;
  #namespaces = new Map();
  #currentLang = 'pt';
  #listeners = new Set();

  constructor({ languages, dictionaries, defaultLanguage = 'pt' }) {
    this.#languages = languages;
    this.#dictionaries = dictionaries;
    this.#currentLang = this.#loadSavedLanguage(defaultLanguage);
  }

  registerNamespace(namespace, dictionaries) {
    if (!namespace || !dictionaries) return;
    this.#namespaces.set(namespace, dictionaries);
  }

  getLang() {
    return this.#currentLang;
  }

  getLanguages() {
    return this.#languages;
  }

  setLang(langId) {
    const valid = this.#languages.some((item) => item.id === langId);
    if (!valid || langId === this.#currentLang) return;
    this.#currentLang = langId;
    this.#persistLanguage(langId);
    this.#listeners.forEach((handler) => handler(this.#currentLang));
  }

  cycleLang() {
    const idx = this.#languages.findIndex((item) => item.id === this.#currentLang);
    const next = this.#languages[(idx + 1) % this.#languages.length];
    this.setLang(next.id);
  }

  t(key, namespace = null) {
    if (namespace && this.#namespaces.has(namespace)) {
      const nsDicts = this.#namespaces.get(namespace);
      const nsDict = nsDicts[this.#currentLang] || nsDicts.pt || {};
      if (key in nsDict) return nsDict[key];
    }
    const dict = this.#dictionaries[this.#currentLang] || this.#dictionaries.pt || {};
    return dict[key] ?? key;
  }

  localize(value) {
    if (value && typeof value === 'object') {
      return value[this.#currentLang] || value.pt || '';
    }
    return value || '';
  }

  subscribe(handler) {
    this.#listeners.add(handler);
    return () => this.#listeners.delete(handler);
  }

  createFacade() {
    return Object.freeze({
      getLang: () => this.getLang(),
      setLang: (lang) => this.setLang(lang),
      cycleLang: () => this.cycleLang(),
      getLanguages: () => this.getLanguages(),
      registerNamespace: (ns, dicts) => this.registerNamespace(ns, dicts),
      t: (key, ns = null) => this.t(key, ns),
      localize: (value) => this.localize(value)
    });
  }

  #loadSavedLanguage(fallback) {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (this.#languages.some((item) => item.id === saved)) return saved;
    } catch {
      // Ignore restricted storage environments
    }
    return fallback;
  }

  #persistLanguage(langId) {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, langId);
    } catch {
      // Ignore restricted storage environments
    }
  }
}
