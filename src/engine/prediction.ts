/**
 * Previsão vs. realidade, fator de correção de tempo e provas de identidade.
 * Módulo puro: sem dependência de interface nem de banco.
 */
import { config as defaultConfig, type Config } from './config';
import type { TaskStats } from './types';

type Cfg = Config['prediction'];
const P = (cfg: Config): Cfg => cfg.prediction;

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

// ---------- Erro de chatice ----------

/** Tarefas concluídas com chatice prevista e real (previsão não pulada). */
export function boredomPairs(tasks: TaskStats[]): TaskStats[] {
  return tasks.filter(
    (t) => t.completed && !t.predictionSkipped && isNum(t.predictedBoredom) && isNum(t.actualBoredom),
  );
}

/** Erro de chatice de uma tarefa: prevista − real (positivo = superestimou). */
export const boredomError = (t: Pick<TaskStats, 'predictedBoredom' | 'actualBoredom'>): number | null =>
  isNum(t.predictedBoredom) && isNum(t.actualBoredom) ? t.predictedBoredom - t.actualBoredom : null;

/** Erro médio de chatice; null sem dados. */
export function meanBoredomError(tasks: TaskStats[]): number | null {
  const pairs = boredomPairs(tasks);
  if (pairs.length === 0) return null;
  return pairs.reduce((a, t) => a + boredomError(t)!, 0) / pairs.length;
}

/**
 * Feedback na hora de prever: com ≥ 3 tarefas concluídas da categoria,
 * estima em quanto uma tarefa prevista como `predicted` costuma terminar.
 */
export function boredomFeedback(
  tasks: TaskStats[],
  category: string,
  predicted: number,
  cfg: Config = defaultConfig,
): { expected: number; basedOn: number } | null {
  const inCat = boredomPairs(tasks).filter((t) => t.category === category);
  if (inCat.length < P(cfg).feedbackMinTasks) return null;
  const err = meanBoredomError(inCat)!;
  const expected = Math.min(10, Math.max(1, Math.round((predicted - err) * 10) / 10));
  return { expected, basedOn: inCat.length };
}

/** Pontos do gráfico previsto × real: últimas 30 tarefas concluídas. */
export function boredomHistory(tasks: TaskStats[], cfg: Config = defaultConfig) {
  return boredomPairs(tasks)
    .sort((a, b) => (a.completedAt ?? 0) - (b.completedAt ?? 0))
    .slice(-P(cfg).historySize)
    .map((t) => ({ id: t.id, predicted: t.predictedBoredom!, actual: t.actualBoredom! }));
}

// ---------- Fator de correção de tempo ----------

/** Razões real ÷ previsto válidas (finitas e positivas). */
export function timeRatios(tasks: TaskStats[]): number[] {
  return tasks
    .filter((t) => t.completed && !t.predictionSkipped && isNum(t.predictedMin) && t.predictedMin > 0 && t.actualMin > 0)
    .map((t) => t.actualMin / t.predictedMin!)
    .filter((r) => Number.isFinite(r) && r > 0);
}

/**
 * Fator = exp( Σ ln(real/previsto) / (n + peso) ).
 * Média geométrica com uma crença inicial de 1,0 que pesa como 5 tarefas.
 * Com 0 tarefas vale exatamente 1.
 */
export function correctionFactorFromRatios(ratios: number[], cfg: Config = defaultConfig): number {
  if (ratios.length === 0) return 1;
  const sum = ratios.reduce((a, r) => a + Math.log(r), 0);
  return Math.exp(sum / (ratios.length + P(cfg).priorWeight));
}

export interface Factor {
  value: number;
  scope: 'categoria' | 'global';
  basedOn: number;
}

/** Fator da categoria se ela tem ≥ 8 tarefas válidas; senão, o global. */
export function correctionFactor(tasks: TaskStats[], category?: string, cfg: Config = defaultConfig): Factor {
  if (category) {
    const catRatios = timeRatios(tasks.filter((t) => t.category === category));
    if (catRatios.length >= P(cfg).categoryMinTasks) {
      return { value: correctionFactorFromRatios(catRatios, cfg), scope: 'categoria', basedOn: catRatios.length };
    }
  }
  const all = timeRatios(tasks);
  return { value: correctionFactorFromRatios(all, cfg), scope: 'global', basedOn: all.length };
}

export const correctedMinutes = (predictedMin: number, factor: number) => Math.round(predictedMin * factor);

/** O coach sugere dividir a tarefa quando o tempo corrigido passa de 90 min. */
export const shouldSplit = (correctedMin: number, cfg: Config = defaultConfig) =>
  correctedMin > P(cfg).splitThresholdMin;

/** Check-in da manhã: soma dos tempos corrigidos e se cabe no dia. */
export function dayFit(
  priorities: { predictedMin?: number; category: string }[],
  tasks: TaskStats[],
  capacityMin: number = defaultConfig.prediction.dayFocusCapacityMin,
  cfg: Config = defaultConfig,
) {
  const totalMin = priorities.reduce((a, p) => {
    if (!isNum(p.predictedMin)) return a;
    return a + correctedMinutes(p.predictedMin, correctionFactor(tasks, p.category, cfg).value);
  }, 0);
  return { totalMin, capacityMin, fits: totalMin <= capacityMin };
}

// ---------- Provas de identidade ----------

/** Tarefa concluída conta como prova se teve ≥ 2 min de sessão ou versão mínima feita. */
export const isProof = (t: TaskStats, cfg: Config = defaultConfig) =>
  t.completed && (t.actualMin >= P(cfg).minSessionMinForProof || t.minimalDone);

export const proofCount = (tasks: TaskStats[], cfg: Config = defaultConfig) =>
  tasks.filter((t) => isProof(t, cfg)).length;

/**
 * Taxa de conclusão dos últimos 30 dias: concluídas ÷ iniciadas, entre as
 * tarefas iniciadas (primeira sessão) na janela. Null se nenhuma foi iniciada.
 */
export function completionRate(tasks: TaskStats[], now: number, cfg: Config = defaultConfig): number | null {
  const since = now - P(cfg).completionWindowDays * 86_400_000;
  const started = tasks.filter((t) => {
    const start = t.startedAt ?? (t.minimalDone ? t.completedAt : undefined);
    return isNum(start) && start >= since;
  });
  if (started.length === 0) return null;
  return started.filter((t) => t.completed).length / started.length;
}
