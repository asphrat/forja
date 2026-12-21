import { config as defaultConfig, type Config } from './config';
import type { SessionCore } from './types';

export interface Band {
  id: string;
  label: string;
  fromHour: number;
  toHour: number; // exclusivo
}

export const BANDS: Band[] = [
  { id: 'madrugada', label: '0h–6h', fromHour: 0, toHour: 6 },
  { id: 'cedo', label: '6h–9h', fromHour: 6, toHour: 9 },
  { id: 'manha', label: '9h–12h', fromHour: 9, toHour: 12 },
  { id: 'almoco', label: '12h–15h', fromHour: 12, toHour: 15 },
  { id: 'tarde', label: '15h–18h', fromHour: 15, toHour: 18 },
  { id: 'noitinha', label: '18h–21h', fromHour: 18, toHour: 21 },
  { id: 'noite', label: '21h–24h', fromHour: 21, toHour: 24 },
];

export const bandOf = (epochMs: number): Band => {
  const h = new Date(epochMs).getHours();
  return BANDS.find((b) => h >= b.fromHour && h < b.toHour)!;
};

export interface GroupStat {
  key: string;
  avgRating: number;
  count: number;
}

const rated = (sessions: SessionCore[]) =>
  sessions.filter((s) => typeof s.rating === 'number' && (s.completed || s.abandoned));

/** Média de nota por grupo, só para grupos com sessões suficientes, da melhor para a pior. */
export function ratingBy(
  sessions: SessionCore[],
  keyOf: (s: SessionCore) => string | undefined,
  cfg: Config = defaultConfig,
): GroupStat[] {
  const groups = new Map<string, number[]>();
  for (const s of rated(sessions)) {
    const k = keyOf(s);
    if (!k) continue;
    groups.set(k, [...(groups.get(k) ?? []), s.rating!]);
  }
  return [...groups.entries()]
    .filter(([, r]) => r.length >= cfg.bestTimes.minSessions)
    .map(([key, r]) => ({ key, count: r.length, avgRating: r.reduce((a, b) => a + b, 0) / r.length }))
    .sort((a, b) => b.avgRating - a.avgRating || b.count - a.count);
}

/** Regra 3: faixas de horário mais produtivas. */
export const bestBands = (sessions: SessionCore[], cfg: Config = defaultConfig) =>
  ratingBy(sessions, (s) => bandOf(s.startedAt).id, cfg);

export const bestLocations = (sessions: SessionCore[], cfg: Config = defaultConfig) =>
  ratingBy(sessions, (s) => s.location, cfg);

/** Diferença de nota média com ritual − sem ritual; null se falta dado de um dos lados. */
export function ritualEffect(sessions: SessionCore[], cfg: Config = defaultConfig): number | null {
  const stats = ratingBy(sessions, (s) => (s.ritualDone === undefined ? undefined : s.ritualDone ? 'com' : 'sem'), cfg);
  const com = stats.find((x) => x.key === 'com');
  const sem = stats.find((x) => x.key === 'sem');
  return com && sem ? com.avgRating - sem.avgRating : null;
}
