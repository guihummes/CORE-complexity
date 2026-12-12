const STAGE_BASE_WIDTH = 540;
const STAGE_BASE_HEIGHT = 960;

export class ShellUI {
  #rootDocument;
  #i18n;
  #audio;
  #onGoToHub;
  #onKeyDown;
  #els = {};
  #currentRoute = { isHub: true, sector: null };

  constructor({ rootDocument, i18n, audio, onGoToHub, onKeyDown }) {
    this.#rootDocument = rootDocument;
    this.#i18n = i18n;
    this.#audio = audio;
    this.#onGoToHub = onGoToHub;
    this.#onKeyDown = onKeyDown;

    this.#cacheElements(rootDocument);
    this.#setupStageScaling();
    this.#bindControls();
    this.syncLocale();
    this.syncMute(this.#audio.isMuted());
  }

  getSceneRoot() {
    return this.#els.sceneRoot;
  }

  clearSceneRoot() {
    this.#els.sceneRoot.innerHTML = '';
    this.#rootDocument.body.classList.remove('meltdown-ambient');
  }

  updateRoute(routeInfo) {
    this.#currentRoute = routeInfo;
    this.#els.gameStage.dataset.route = routeInfo.isHub ? 'hub' : 'minigame';
    this.#els.btnHub.classList.toggle('hidden', routeInfo.isHub);
    this.#renderHeaderTitle();
  }

  syncLocale() {
    const lang = this.#i18n.getLang();
    const activeLang = this.#i18n.getLanguages().find((item) => item.id === lang);
    this.#rootDocument.documentElement.lang = this.#i18n.t('htmlLang');
    this.#rootDocument.title = this.#i18n.t('pageTitle');
    this.#els.btnHub.textContent = this.#i18n.t('backToHub');
    this.#els.btnHub.title = this.#i18n.t('backToHubTitle');
    this.#els.btnLang.textContent = activeLang ? activeLang.label : lang.toUpperCase();
    this.#els.btnLang.title = this.#i18n.t('langTitle');
    this.#els.btnMute.title = this.#i18n.t('muteTitle');
    this.#renderHeaderTitle();
  }

  syncMute(isMuted) {
    this.#els.btnMute.classList.toggle('is-muted', isMuted);
    this.#els.iconSoundOn.classList.toggle('hidden', isMuted);
    this.#els.iconSoundOff.classList.toggle('hidden', !isMuted);
  }

  #cacheElements(doc) {
    this.#els = {
      gameStage: doc.getElementById('game-stage'),
      sceneRoot: doc.getElementById('scene-root'),
      shellTitle: doc.getElementById('shell-title'),
      btnHub: doc.getElementById('shell-btn-hub'),
      btnLang: doc.getElementById('shell-btn-lang'),
      btnMute: doc.getElementById('shell-btn-mute'),
      iconSoundOn: doc.getElementById('shell-icon-sound-on'),
      iconSoundOff: doc.getElementById('shell-icon-sound-off')
    };
  }

  #renderHeaderTitle() {
    if (this.#currentRoute.isHub || !this.#currentRoute.sector) {
      this.#els.shellTitle.textContent = this.#i18n.t('shellBrand');
      return;
    }
    const { sectorCode, titleKey } = this.#currentRoute.sector;
    this.#els.shellTitle.textContent = `${sectorCode} // ${this.#i18n.t(titleKey)}`;
  }

  #setupStageScaling() {
    const updateScale = () => this.#updateStageScale();
    updateScale();
    window.addEventListener('resize', updateScale);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', updateScale);
    }
  }

  #updateStageScale() {
    const vw = window.visualViewport ? window.visualViewport.width : window.innerWidth;
    const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    const scale = Math.min(vw / STAGE_BASE_WIDTH, vh / STAGE_BASE_HEIGHT);
    this.#els.gameStage.style.transform = `scale(${scale})`;
  }

  #bindControls() {
    [this.#els.btnHub, this.#els.btnLang, this.#els.btnMute].forEach((btn) => {
      btn.addEventListener('mouseenter', () => this.#audio.playUiHover());
    });

    this.#els.btnHub.addEventListener('click', () => {
      this.#audio.unlock();
      this.#audio.playUiClick();
      if (typeof this.#onGoToHub === 'function') this.#onGoToHub();
    });

    this.#els.btnLang.addEventListener('click', () => {
      this.#audio.unlock();
      this.#audio.playUiClick();
      this.#i18n.cycleLang();
    });

    this.#els.btnMute.addEventListener('click', () => {
      this.#audio.toggleMute();
    });

    window.addEventListener('keydown', (event) => {
      if (typeof this.#onKeyDown === 'function') this.#onKeyDown(event);
    });
  }
}
