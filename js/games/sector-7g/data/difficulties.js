export const GAME_CONFIG = Object.freeze({
  INITIAL_TEMP: 45,
  MELTDOWN_THRESHOLD: 75,
  WIN_SCORE: 1500,
  WIN_TEMP: 0,
  LOSS_TEMP: 100,
  BASE_CORRECT_POINTS: 100,
  MAX_SPEED_BONUS: 100,
  TIMER_INTERVAL_MS: 50,
  ROUND_FEEDBACK_DELAY_MS: 580,
  WRONG_FEEDBACK_DELAY_MS: 1150,
  FIRST_CHALLENGE_DELAY_MS: 2200,
  FAKEOUT_PAUSE_MS: 1000,
  FAKEOUT_TYPING_ESTIMATE_MS: 2200
});

export const DIFFICULTIES = Object.freeze([
  {
    id: 'intern',
    name: { pt: 'Estagiário', en: 'Intern' },
    badge: { pt: 'FÁCIL', en: 'EASY' },
    timeLimit: 6,
    errorPenalty: 6,
    correctCooling: 6,
    description: {
      pt: '6s por rodada • Erro +6% • Acerto -6%',
      en: '6s per round • Error +6% • Hit -6%'
    },
    accent: 'cyan'
  },
  {
    id: 'operator',
    name: { pt: 'Operador Pleno', en: 'Lead Operator' },
    badge: { pt: 'MÉDIO', en: 'MEDIUM' },
    timeLimit: 4,
    errorPenalty: 8,
    correctCooling: 4,
    description: {
      pt: '4s por rodada • Erro +8% • Acerto -4%',
      en: '4s per round • Error +8% • Hit -4%'
    },
    accent: 'amber'
  },
  {
    id: 'overload',
    name: { pt: 'Sobrecarga Crítica', en: 'Critical Overload' },
    badge: { pt: 'DIFÍCIL', en: 'HARD' },
    timeLimit: 2,
    errorPenalty: 10,
    correctCooling: 3,
    description: {
      pt: '2s por rodada • Erro +10% • Acerto -3%',
      en: '2s per round • Error +10% • Hit -3%'
    },
    accent: 'red'
  }
]);
