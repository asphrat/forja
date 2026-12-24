import { config as defaultConfig, type Config } from '../config';

/** XP total necessário para chegar ao nível `level` (nível 1 = 0 XP). */
export function xpForLevel(level: number, base: number, step: number): number {
  const n = level - 1; // número de subidas
  return n * base + (step * n * (n - 1)) / 2;
}

export interface LevelInfo {
  level: number;
  /** XP dentro do nível atual. */
  into: number;
  /** XP para chegar ao próximo nível, a partir do início do atual. */
  span: number;
}

function levelFrom(xp: number, base: number, step: number): LevelInfo {
  let level = 1;
  while (xpForLevel(level + 1, base, step) <= xp) level++;
  const start = xpForLevel(level, base, step);
  return { level, into: xp - start, span: xpForLevel(level + 1, base, step) - start };
}

export const levelInfo = (xp: number, cfg: Config = defaultConfig) =>
  levelFrom(Math.max(0, xp), cfg.game.level.base, cfg.game.level.step);

export const attributeLevel = (points: number, cfg: Config = defaultConfig) =>
  levelFrom(Math.max(0, points), cfg.game.attributeLevel.base, cfg.game.attributeLevel.step);

/** Títulos de ferreiro por nível mínimo. */
export const TITLES: { min: number; title: string }[] = [
  { min: 1, title: 'Aprendiz' },
  { min: 3, title: 'Ajudante de forja' },
  { min: 5, title: 'Oficial' },
  { min: 8, title: 'Ferreiro' },
  { min: 12, title: 'Armeiro' },
  { min: 16, title: 'Mestre-ferreiro' },
  { min: 20, title: 'Mestre-forjador' },
  { min: 25, title: 'Lenda da forja' },
];

export function titleFor(level: number): string {
  let t = TITLES[0].title;
  for (const x of TITLES) if (level >= x.min) t = x.title;
  return t;
}

/** Próximo título e em que nível ele chega; null no último. */
export function nextTitle(level: number) {
  return TITLES.find((x) => x.min > level) ?? null;
}
