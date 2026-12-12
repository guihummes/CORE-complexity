import { SceneBase } from '../core/SceneBase.js';

export class HubScene extends SceneBase {
  #registry;
  #containerEl = null;
  #services = null;

  constructor({ registry }) {
    super();
    this.#registry = registry;
  }

  mount(containerEl, services) {
    this.#containerEl = containerEl;
    this.#services = services;
    this.#render();
  }

  unmount() {
    if (this.#containerEl) {
      this.#containerEl.innerHTML = '';
      this.#containerEl = null;
    }
    this.#services = null;
  }

  onLocaleChange() {
    if (this.#containerEl && this.#services) {
      this.#render();
    }
  }

  onKeyDown(event) {
    if (event.repeat || !this.#services) return;
    if (event.key === 'Enter') {
      const firstReady = this.#registry.getAll().find((item) => item.status === 'ready');
      if (firstReady) this.#launchSector(firstReady.id);
    }
  }

  #render() {
    const { i18n } = this.#services;
    this.#containerEl.innerHTML = `
      <section class="hub-scene">
        <div class="hub-bg-grid" aria-hidden="true"></div>
        <header class="hub-header">
          <div class="hub-kicker">${i18n.t('hubKicker')}</div>
          <h1 class="hub-title">${i18n.t('hubTitle')}</h1>
          <p class="hub-subtitle">${i18n.t('hubSubtitle')}</p>
        </header>
        <div class="hub-sector-list" id="hub-sector-list"></div>
      </section>
    `;
    this.#renderSectorCards();
  }

  #renderSectorCards() {
    const listEl = this.#containerEl.querySelector('#hub-sector-list');
    const sectors = this.#registry.getAll();
    sectors.forEach((sector) => {
      listEl.appendChild(this.#buildSectorCard(sector));
    });
  }

  #buildSectorCard(sector) {
    const { i18n, storage, audio } = this.#services;
    const isReady = sector.status === 'ready';
    const progress = isReady ? storage.getSectorProgress(sector.id) : null;

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `sector-card ${isReady ? 'is-ready' : 'is-locked'}`;
    card.dataset.accent = sector.themeAccent;
    card.disabled = !isReady;
    card.innerHTML = this.#buildCardHtml(sector, isReady, progress, i18n);

    if (isReady) {
      card.addEventListener('mouseenter', () => audio.playUiHover());
      card.addEventListener('click', () => this.#launchSector(sector.id));
    }
    return card;
  }

  #buildCardHtml(sector, isReady, progress, i18n) {
    const statusLabel = isReady ? i18n.t('statusReady') : i18n.t('statusLocked');
    const ctaLabel = isReady ? i18n.t('enterSector') : `🔒 ${i18n.t('lockedSector')}`;
    const recordHtml = this.#buildProgressHtml(isReady, progress, i18n);

    return `
      <div class="sector-card-top">
        <span class="sector-code">${sector.sectorCode}</span>
        <span class="sector-tag">${i18n.t(sector.topicTag)}</span>
        <span class="sector-status">${statusLabel}</span>
      </div>
      <h2 class="sector-title">${i18n.t(sector.titleKey)}</h2>
      <p class="sector-desc">${i18n.t(sector.descKey)}</p>
      <div class="sector-card-footer">
        <span class="sector-progress">${recordHtml}</span>
        <span class="sector-cta">${ctaLabel}</span>
      </div>
    `;
  }

  #buildProgressHtml(isReady, progress, i18n) {
    if (!isReady) return '---';
    if (!progress || progress.plays === 0) return i18n.t('noRecord');
    return `${i18n.t('recordLabel')}: <strong>${progress.bestScore}</strong> • ${i18n.t('winsLabel')}: <strong>${progress.wins}</strong>`;
  }

  #launchSector(sectorId) {
    const { audio, navigation } = this.#services;
    audio.unlock();
    audio.playUiClick();
    navigation.openSector(sectorId);
  }
}
