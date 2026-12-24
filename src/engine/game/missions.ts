import { toDateKey, type DateKey } from '../dates';
import type { GameInput } from './types';

export interface Mission {
  kind: 'habito' | 'prioridade';
  id: string;
  done: boolean;
  minimal?: boolean;
}

const isDone = (s?: string) => s === 'feito' || s === 'minimo';

/**
 * Missões de um dia: hábitos que já tinham começado e as prioridades
 * escolhidas no check-in daquele dia.
 */
export function dayMissions(input: GameInput, date: DateKey): Mission[] {
  const logs = new Map(input.logs.filter((l) => l.date === date).map((l) => [l.habitId, l.status]));
  const habits: Mission[] = input.habits
    .filter((h) => h.state !== 'proposto' && h.startedOn && h.startedOn <= date)
    .map((h) => ({ kind: 'habito', id: h.id, done: isDone(logs.get(h.id)), minimal: logs.get(h.id) === 'minimo' }));
  const journal = input.journal.find((j) => j.date === date);
  const tasks = new Map(input.tasks.map((t) => [t.id, t]));
  const priorities: Mission[] = (journal?.priorities ?? []).map((id) => {
    const t = tasks.get(id);
    return { kind: 'prioridade', id, done: !!t?.completedAt && toDateKey(new Date(t.completedAt)) <= date };
  });
  return [...habits, ...priorities];
}

/** Fração de missões feitas no dia; null se o dia não tem missões. */
export function dayCompletion(input: GameInput, date: DateKey): number | null {
  const m = dayMissions(input, date);
  if (m.length === 0) return null;
  return m.filter((x) => x.done).length / m.length;
}

/** Dia ativo = ao menos uma missão feita. */
export const isActiveDay = (input: GameInput, date: DateKey) => dayMissions(input, date).some((m) => m.done);
