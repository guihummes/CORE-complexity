import { EventBus } from './core/EventBus.js';
import { GameEngine } from './core/GameEngine.js';
import { ALGORITHMS, COMPLEXITY_OPTIONS } from './data/algorithms.js';
import { AUDIO_TRACKS } from './data/audioTracks.js';
import { DIALOGUES } from './data/dialogues.js';
import { DIFFICULTIES, GAME_CONFIG } from './data/difficulties.js';
import { SUPPORTED_LANGUAGES, UI_TEXTS } from './data/locales.js';
import { AudioManager } from './systems/AudioManager.js';
import { ReactorView } from './systems/ReactorView.js';
import { UIManager } from './ui/UIManager.js';

function getSavedLanguage() {
  try {
    const saved = localStorage.getItem('core_complexity_lang');
    if (SUPPORTED_LANGUAGES.some((item) => item.id === saved)) {
      return saved;
    }
  } catch {
    // Fallback to default language
  }
  return 'pt';
}

function bootstrap() {
  const eventBus = new EventBus();
  const defaultLanguage = getSavedLanguage();
  const reactorCanvas = document.getElementById('reactor-canvas');

  new AudioManager({
    eventBus,
    tracks: AUDIO_TRACKS
  });

  const reactorView = new ReactorView({
    eventBus,
    canvas: reactorCanvas
  });

  new UIManager({
    eventBus,
    complexityOptions: COMPLEXITY_OPTIONS,
    difficulties: DIFFICULTIES,
    languages: SUPPORTED_LANGUAGES,
    uiTexts: UI_TEXTS,
    rootDocument: document,
    defaultLanguage
  });

  const gameEngine = new GameEngine({
    eventBus,
    algorithms: ALGORITHMS,
    difficulties: DIFFICULTIES,
    dialogues: DIALOGUES,
    config: GAME_CONFIG,
    defaultLanguage
  });

  reactorView.start();
  gameEngine.init();
}

document.addEventListener('DOMContentLoaded', bootstrap);
