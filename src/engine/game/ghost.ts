import { addDays, weekday, type DateKey } from '../dates';
import { seasonDay } from './season';
import { xpBetween } from './xp';
import type { XpEvent } from './types';

export interface GhostComparison {
  /** Contra quem: a temporada anterior no mesmo dia, ou a semana passada até o mesmo dia. */
  against: 'temporada' | 'semana';
  you: number;
  ghost: number;
  /** Dia da temporada ou da semana usado na comparação. */
  day: number;
}

/**
 * Rival fantasma: o seu próprio XP no mesmo ponto da temporada anterior.
 * Sem temporada anterior, compara esta semana (de segunda até hoje) com a
 * semana passada até o mesmo dia.
 */
export function ghostComparison(
  events: XpEvent[],
  today: DateKey,
  current?: { startDate: DateKey },
  previous?: { startDate: DateKey },
): GhostComparison {
  if (current && previous) {
    const day = seasonDay(current.startDate, today);
    return {
      against: 'temporada',
      day,
      you: xpBetween(events, current.startDate, today),
      ghost: xpBetween(events, previous.startDate, addDays(previous.startDate, day - 1)),
    };
  }
  const sinceMonday = (weekday(today) + 6) % 7; // segunda = 0
  const monday = addDays(today, -sinceMonday);
  return {
    against: 'semana',
    day: sinceMonday + 1,
    you: xpBetween(events, monday, today),
    ghost: xpBetween(events, addDays(monday, -7), addDays(today, -7)),
  };
}
