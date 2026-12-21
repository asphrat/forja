/**
 * Todos os limites do motor do coach ficam aqui.
 * Os valores iniciais vêm do blueprint; ajuste com o uso.
 */
export const config = {
  habit: {
    /** Mínimo → Crescendo: consistência ≥ threshold nos últimos windowDays dias válidos. */
    toGrowing: { windowDays: 14, threshold: 0.8 },
    /** Crescendo → Automático. */
    toAutomatic: { windowDays: 21, threshold: 0.85 },
    /** Dias seguidos perdidos que levam Mínimo/Crescendo para Recuperação. */
    missedDaysToRecovery: 2,
    /** Dias seguidos feitos que tiram de Recuperação de volta para Mínimo. */
    recoveryStreakToMinimal: 3,
    /** Janela da "força do hábito" no painel. */
    strengthWindowDays: 21,
  },
  session: {
    defaultDurationMin: 25,
    minDurationMin: 10,
    maxDurationMin: 120,
    /** Sessões seguidas concluídas e bem avaliadas para aumentar a duração. */
    streakToIncrease: 5,
    /** Nota mínima (1 a 5) para a sessão contar como "bem avaliada". */
    goodRating: 4,
    increaseMin: 5,
    decreaseMin: 5,
    /** Abaixo desta taxa de sucesso na semana, reduz a duração e sugere o nível leve. */
    lowSuccessRate: 0.6,
    /** Mínimo de sessões na semana para avaliar a taxa de sucesso. */
    minSessionsForWeeklyRate: 3,
    weekDays: 7,
  },
  stuckTask: {
    postponesToTrigger: 2,
  },
  prediction: {
    /** Peso da crença inicial de 1,0 no fator de correção (equivale a N tarefas). */
    priorWeight: 5,
    /** Tarefas concluídas numa categoria para usar o fator da categoria. */
    categoryMinTasks: 8,
    /** Tarefas da categoria para mostrar o feedback na hora de prever. */
    feedbackMinTasks: 3,
    /** Pontos no gráfico de previsto × real. */
    historySize: 30,
    /** Minutos de sessão para uma tarefa concluída contar como prova. */
    minSessionMinForProof: 2,
    /** Tempo corrigido acima do qual o coach sugere dividir a tarefa. */
    splitThresholdMin: 90,
    completionWindowDays: 30,
    /** Minutos de foco que cabem num dia (check-in da manhã). */
    dayFocusCapacityMin: 240,
  },
  environment: {
    /** Cumprimento do checklist na semana para sugerir um item novo. */
    complianceToGrow: 0.8,
    windowDays: 7,
    minSessions: 3,
  },
  bestTimes: {
    /** Sessões avaliadas numa faixa para ela entrar na comparação. */
    minSessions: 3,
  },
} as const;

export type Config = typeof config;
