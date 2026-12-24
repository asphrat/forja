import { config as defaultConfig, type Config } from '../config';
import { addDays, diffDays, type DateKey } from '../dates';
import { dayCompletion, isActiveDay } from './missions';
import type { GameInput } from './types';

export type RankId = 'ferro' | 'cobre' | 'prata' | 'ouro' | 'platina';

export const seasonEnd = (start: DateKey, cfg: Config = defaultConfig) => addDays(start, cfg.game.seasonDays - 1);

/** Dia da temporada (1 a 66); pode passar de 66 depois do fim. */
export const seasonDay = (start: DateKey, today: DateKey) => diffDays(start, today) + 1;

export const isSeasonOver = (start: DateKey, today: DateKey, cfg: Config = defaultConfig) =>
  today > seasonEnd(start, cfg);

/** Dias da temporada já vividos (até hoje ou até o fim), sem os congelados. */
function seasonDates(input: GameInput, start: DateKey, today: DateKey, cfg: Config): DateKey[] {
  const end = seasonEnd(start, cfg);
  const last = today < end ? today : end;
  const out: DateKey[] = [];
  for (let d = start; d <= last; d = addDays(d, 1)) if (!input.frozen(d)) out.push(d);
  return out;
}

/**
 * Pontuação da temporada (0 a 100): média da fração de missões feitas por dia.
 * Dias sem missões não contam; hoje só conta se já teve alguma missão feita.
 * Null enquanto não há nenhum dia para contar.
 */
export function seasonScore(input: GameInput, start: DateKey, today: DateKey, cfg: Config = defaultConfig): number | null {
  const ratios: number[] = [];
  for (const d of seasonDates(input, start, today, cfg)) {
    const r = dayCompletion(input, d);
    if (r === null) continue;
    if (d === today && r === 0) continue;
    ratios.push(r);
  }
  if (ratios.length === 0) return null;
  return Math.round((ratios.reduce((a, b) => a + b, 0) / ratios.length) * 100);
}

export function rankFor(score: number | null, cfg: Config = defaultConfig) {
  const ranks = cfg.game.ranks as readonly { id: RankId; label: string; min: number }[];
  let r = ranks[0];
  for (const x of ranks) if ((score ?? 0) >= x.min) r = x;
  return r;
}

export function nextRank(score: number | null, cfg: Config = defaultConfig) {
  return (cfg.game.ranks.find((x) => x.min > (score ?? 0)) ?? null) as { id: RankId; label: string; min: number } | null;
}

/** Cores dos metais, do menos ao mais nobre. */
export const RANK_COLOR: Record<RankId, string> = {
  ferro: '#8b8f94',
  cobre: '#c8754a',
  prata: '#d4d7dc',
  ouro: '#e8b923',
  platina: '#b8d8e8',
};

/** Estágio da peça forjada (0 = lingote bruto … 5 = peça acabada). */
export function pieceStage(start: DateKey, today: DateKey, cfg: Config = defaultConfig): number {
  const days = cfg.game.seasonDays;
  const day = Math.min(days, Math.max(0, seasonDay(start, today)));
  const stages = cfg.game.pieceStages;
  return Math.min(stages - 1, Math.floor((day / days) * stages));
}

/** Marcos da temporada já alcançados, com se valeram o bônus. */
export function milestonesReached(input: GameInput, start: DateKey, today: DateKey, cfg: Config = defaultConfig) {
  const out: { day: number; date: DateKey; earned: boolean; xp: number }[] = [];
  for (const [k, xp] of Object.entries(cfg.game.milestones)) {
    const day = Number(k);
    const date = addDays(start, day - 1);
    if (date > today) continue;
    const dates: DateKey[] = [];
    for (let d = start; d <= date; d = addDays(d, 1)) if (!input.frozen(d)) dates.push(d);
    const active = dates.filter((d) => isActiveDay(input, d)).length;
    const earned = dates.length > 0 && active / dates.length >= cfg.game.milestoneActiveShare;
    out.push({ day, date, earned, xp });
  }
  return out.sort((a, b) => a.day - b.day);
}
