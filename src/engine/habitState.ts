import { config as defaultConfig, type Config } from './config';
import { addDays, type DateKey } from './dates';
import { noFrozen, type FrozenFn, type HabitCore, type HabitLogCore, type HabitState } from './types';

/** Estados em que o hábito está "em construção" (regra 1 do motor). */
export const BUILDING_STATES: readonly HabitState[] = ['minimo', 'crescendo', 'recuperacao'];

export const isDone = (status: HabitLogCore['status'] | undefined) =>
  status === 'feito' || status === 'minimo';

type DayResult = 'feito' | 'perdido';

/**
 * Percorre os dias de `today` para trás até `since` (inclusive) e devolve o
 * resultado de cada dia válido, do mais recente ao mais antigo.
 * - Dias congelados (registro 'congelado' ou modo férias) são ignorados.
 * - Hoje só entra se já foi feito: o dia ainda não acabou.
 * - Dia sem registro antes de hoje conta como perdido.
 */
export function eligibleDays(
  logs: HabitLogCore[],
  since: DateKey,
  today: DateKey,
  limit: number,
  frozen: FrozenFn = noFrozen,
): DayResult[] {
  const byDate = new Map(logs.map((l) => [l.date, l.status]));
  const out: DayResult[] = [];
  for (let d = today; d >= since && out.length < limit; d = addDays(d, -1)) {
    const status = byDate.get(d);
    if (status === 'congelado' || frozen(d)) continue;
    if (d === today && !isDone(status)) continue;
    out.push(isDone(status) ? 'feito' : 'perdido');
  }
  return out;
}

/** Consistência dos últimos `windowDays` dias válidos; null se ainda não há dias suficientes. */
export function consistency(
  logs: HabitLogCore[],
  since: DateKey,
  today: DateKey,
  windowDays: number,
  frozen: FrozenFn = noFrozen,
): number | null {
  const days = eligibleDays(logs, since, today, windowDays, frozen);
  if (days.length < windowDays) return null;
  return days.filter((d) => d === 'feito').length / windowDays;
}

function leadingRun(days: DayResult[], kind: DayResult): number {
  let n = 0;
  for (const d of days) {
    if (d !== kind) break;
    n++;
  }
  return n;
}

export interface Transition {
  from: HabitState;
  to: HabitState;
  /** Chave de motivo, usada para escolher a mensagem do coach. */
  reason: 'aceito' | 'consistente' | 'automatizado' | 'dias_perdidos' | 'recuperado';
}

/** Proposto → Mínimo, quando aceito no check-in (ou a pedido). */
export function acceptHabit(habit: HabitCore, today: DateKey): (HabitCore & { transition: Transition }) | null {
  if (habit.state !== 'proposto') return null;
  return {
    state: 'minimo',
    stateSince: today,
    transition: { from: 'proposto', to: 'minimo', reason: 'aceito' },
  };
}

/**
 * Aplica a máquina de estados do hábito com os registros até hoje.
 * Devolve o novo estado ou null se nada muda. Recuperação tem prioridade
 * sobre progresso. Só considera dias desde a entrada no estado atual.
 */
export function evaluateHabit(
  habit: HabitCore,
  logs: HabitLogCore[],
  today: DateKey,
  frozen: FrozenFn = noFrozen,
  cfg: Config = defaultConfig,
): (HabitCore & { transition: Transition }) | null {
  const h = cfg.habit;
  const move = (to: HabitState, reason: Transition['reason']) => ({
    state: to,
    stateSince: today,
    transition: { from: habit.state, to, reason },
  });

  switch (habit.state) {
    case 'minimo':
    case 'crescendo': {
      const recent = eligibleDays(logs, habit.stateSince, today, h.missedDaysToRecovery, frozen);
      if (leadingRun(recent, 'perdido') >= h.missedDaysToRecovery) {
        return move('recuperacao', 'dias_perdidos');
      }
      const rule = habit.state === 'minimo' ? h.toGrowing : h.toAutomatic;
      const c = consistency(logs, habit.stateSince, today, rule.windowDays, frozen);
      if (c !== null && c >= rule.threshold) {
        return habit.state === 'minimo'
          ? move('crescendo', 'consistente')
          : move('automatico', 'automatizado');
      }
      return null;
    }
    case 'recuperacao': {
      const recent = eligibleDays(logs, habit.stateSince, today, h.recoveryStreakToMinimal, frozen);
      if (leadingRun(recent, 'feito') >= h.recoveryStreakToMinimal) {
        return move('minimo', 'recuperado');
      }
      return null;
    }
    default:
      return null;
  }
}

/**
 * Força do hábito para o painel: fração de dias feitos nos últimos 21 dias
 * de calendário (sem exigir sequência perfeita). Dias congelados e dias antes
 * da criação não contam. Null se não há nenhum dia válido.
 */
export function habitStrength(
  logs: HabitLogCore[],
  createdOn: DateKey,
  today: DateKey,
  frozen: FrozenFn = noFrozen,
  cfg: Config = defaultConfig,
): number | null {
  const window = cfg.habit.strengthWindowDays;
  const start = addDays(today, -window);
  const since = createdOn > start ? createdOn : start;
  const days = eligibleDays(logs, since, today, window, frozen);
  if (days.length === 0) return null;
  return days.filter((d) => d === 'feito').length / days.length;
}
