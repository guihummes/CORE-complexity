import { CoreCodeScene } from '../games/coreCode/CoreCodeScene.js';
import { Sector7GGame } from '../games/sector-7g/Sector7GGame.js';

export const SECTORS = Object.freeze([
  {
    id: 'sector-7g',
    sectorCode: 'SETOR 7G',
    titleKey: 'sector7gTitle',
    descKey: 'sector7gDesc',
    topicTag: 'sector7gTag',
    status: 'ready',
    themeAccent: 'cyan',
    factory: (descriptor) => new Sector7GGame(descriptor)
  },
  {
    id: 'core-code',
    sectorCode: 'SETOR 4B',
    titleKey: 'sector4bTitle',
    descKey: 'sector4bDesc',
    topicTag: 'sector4bTag',
    status: 'ready',
    themeAccent: 'amber',
    factory: (descriptor) => new CoreCodeScene(descriptor)
  },
  {
    id: 'sector-9a',
    sectorCode: 'SETOR 9A',
    titleKey: 'sector9aTitle',
    descKey: 'sector9aDesc',
    topicTag: 'sector9aTag',
    status: 'locked',
    themeAccent: 'orange',
    factory: null
  },
  {
    id: 'sector-2x',
    sectorCode: 'SETOR 2X',
    titleKey: 'sector2xTitle',
    descKey: 'sector2xDesc',
    topicTag: 'sector2xTag',
    status: 'locked',
    themeAccent: 'purple',
    factory: null
  }
]);
