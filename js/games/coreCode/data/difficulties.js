export const CORE_CODE_CONFIG = Object.freeze({
  INITIAL_TEMP: 20,
  CRITICAL_THRESHOLD: 75,
  MAX_TEMP: 100,
  BASE_PATCH_POINTS: 150,
  MAX_SPEED_BONUS: 100,
  TIMER_INTERVAL_MS: 100,
  SUCCESS_SIM_DELAY_MS: 1550,
  BUG_SIM_DELAY_MS: 1950
});

export const CORE_CODE_DIFFICULTIES = Object.freeze([
  {
    id: 'intern',
    name: { pt: 'Estagiário', en: 'Intern' },
    badge: { pt: 'SEM TEMPO', en: 'NO TIMER' },
    timeLimit: null,
    errorPenalty: 18,
    correctCooling: 12,
    description: {
      pt: 'Sem limite de tempo • Erro +18% temp • Acerto -12%',
      en: 'No time limit • Error +18% heat • Patch -12%'
    },
    accent: 'cyan'
  },
  {
    id: 'operator',
    name: { pt: 'Operador Pleno', en: 'Lead Operator' },
    badge: { pt: '40s', en: '40s' },
    timeLimit: 40,
    errorPenalty: 22,
    correctCooling: 10,
    description: {
      pt: '40s por algoritmo • Erro +22% temp • Acerto -10%',
      en: '40s per algorithm • Error +22% heat • Patch -10%'
    },
    accent: 'amber'
  },
  {
    id: 'critical',
    name: { pt: 'Sobrecarga Crítica', en: 'Critical Overload' },
    badge: { pt: '25s', en: '25s' },
    timeLimit: 25,
    errorPenalty: 28,
    correctCooling: 8,
    description: {
      pt: '25s por algoritmo • Erro +28% temp • Acerto -8%',
      en: '25s per algorithm • Error +28% heat • Patch -8%'
    },
    accent: 'red'
  }
]);
