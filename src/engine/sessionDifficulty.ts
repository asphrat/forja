import { config as defaultConfig, type Config } from './config';
import type { SessionCore, SessionLevel } from './types';

export interface DurationSuggestion {
  durationMin: number;
  change: 'aumentou' | 'reduziu' | null;
  suggestLevel?: SessionLevel;
}

const isGood = (s: SessionCore, cfg: Config) =>
  s.completed && (s.rating ?? 0) >= cfg.session.goodRating;

/**
 * Regra 2: dificuldade adaptativa, mirando ~80% de sucesso.
 * - As últimas 5 sessões (depois do último ajuste) concluídas e bem avaliadas: +5 min.
 * - Taxa de sucesso na última semana (depois do último ajuste) abaixo de 60%: −5 min e nível leve.
 * Só olha sessões posteriores ao último ajuste, para não aumentar a cada sessão nova.
 */
export function suggestDuration(
  currentMin: number,
  sessions: SessionCore[],
  now: number,
  lastAdjustedAt = 0,
  cfg: Config = defaultConfig,
): DurationSuggestion {
  const s = cfg.session;
  const recent = sessions
    .filter((x) => x.startedAt > lastAdjustedAt && (x.completed || x.abandoned))
    .sort((a, b) => a.startedAt - b.startedAt);

  const lastN = recent.slice(-s.streakToIncrease);
  if (lastN.length === s.streakToIncrease && lastN.every((x) => isGood(x, cfg))) {
    const durationMin = Math.min(currentMin + s.increaseMin, s.maxDurationMin);
    return { durationMin, change: durationMin > currentMin ? 'aumentou' : null };
  }

  const weekAgo = now - s.weekDays * 86_400_000;
  const week = recent.filter((x) => x.startedAt >= weekAgo);
  if (week.length >= s.minSessionsForWeeklyRate) {
    const rate = week.filter((x) => x.completed).length / week.length;
    if (rate < s.lowSuccessRate) {
      const durationMin = Math.max(currentMin - s.decreaseMin, s.minDurationMin);
      return {
        durationMin,
        change: durationMin < currentMin ? 'reduziu' : null,
        suggestLevel: 'leve',
      };
    }
  }
  return { durationMin: currentMin, change: null };
}
