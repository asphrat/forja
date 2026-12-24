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
  game: {
    seasonDays: 66,
    /** Dias da temporada que são marcos, com o XP de bônus de cada um. */
    milestones: { 7: 25, 21: 50, 33: 75, 66: 150 } as Record<number, number>,
    /** Fração de dias ativos até o marco para ganhar o bônus. */
    milestoneActiveShare: 0.5,
    xp: {
      habitFull: 10,
      habitMinimal: 5,
      taskProof: 15,
      priorityBonus: 10,
      sessionBase: 10,
      /** +1 XP a cada N minutos de sessão concluída. */
      sessionMinutesPerPoint: 5,
      /** Sessão "só 2 minutos" concluída, ou sessão encerrada com ao menos 2 min. */
      smallSession: 3,
      checkin: 5,
      journalLine: 5,
      habitGrowing: 30,
      habitAutomatic: 100,
    },
    /** XP para ir do nível L ao L+1 = base + step × (L − 1). */
    level: { base: 100, step: 50 },
    attributeLevel: { base: 50, step: 25 },
    /** Sequência: 1 dia perdido é perdoado se não houve outro perdão nos últimos N dias. */
    streakGraceWindowDays: 7,
    /** Pontuação mínima (0–100) de cada rank, do menos ao mais nobre. */
    ranks: [
      { id: 'ferro', label: 'Ferro', min: 0 },
      { id: 'cobre', label: 'Cobre', min: 40 },
      { id: 'prata', label: 'Prata', min: 55 },
      { id: 'ouro', label: 'Ouro', min: 70 },
      { id: 'platina', label: 'Platina', min: 85 },
    ],
    pieceStages: 6,
  },
} as const;

export type Config = typeof config;
