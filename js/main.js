import { MinigameRegistry } from './core/MinigameRegistry.js';
import { SceneManager } from './core/SceneManager.js';
import { AUDIO_TRACKS } from './data/audioTracks.js';
import { PLATFORM_TEXTS, SUPPORTED_LANGUAGES } from './data/platformLocales.js';
import { SECTORS } from './data/sectors.js';
import { HubScene } from './shell/HubScene.js';
import { ShellUI } from './shell/ShellUI.js';
import { AudioManager } from './systems/AudioManager.js';
import { LocaleManager } from './systems/LocaleManager.js';
import { StorageManager } from './systems/StorageManager.js';

function bootstrap() {
  const i18n = new LocaleManager({
    languages: SUPPORTED_LANGUAGES,
    dictionaries: PLATFORM_TEXTS,
    defaultLanguage: 'pt'
  });

  const storage = new StorageManager();
  const audio = new AudioManager({ tracks: AUDIO_TRACKS });
  const registry = new MinigameRegistry();
  registry.registerAll(SECTORS);

  let sceneManager = null;

  const shellUI = new ShellUI({
    rootDocument: document,
    i18n,
    audio,
    onGoToHub: () => sceneManager.goToHub(),
    onKeyDown: (event) => sceneManager.handleKeyDown(event)
  });

  sceneManager = new SceneManager({
    containerEl: shellUI.getSceneRoot(),
    clearContainer: () => shellUI.clearSceneRoot(),
    registry,
    hubFactory: () => new HubScene({ registry }),
    audio,
    i18n,
    storage,
    onRouteChange: (routeInfo) => shellUI.updateRoute(routeInfo)
  });

  i18n.subscribe((lang) => {
    shellUI.syncLocale();
    sceneManager.handleLocaleChange(lang);
  });

  audio.subscribeMute((isMuted) => {
    shellUI.syncMute(isMuted);
  });

  sceneManager.goToHub();
}

document.addEventListener('DOMContentLoaded', bootstrap);
