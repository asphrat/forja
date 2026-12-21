import { config as defaultConfig, type Config } from './config';
import type { SessionCore } from './types';

/** Cumprimento médio do checklist de ambiente nas sessões dadas; null se não houver checklist. */
export function environmentCompliance(sessions: SessionCore[]): number | null {
  const withList = sessions.filter((s) => (s.environmentTotal ?? 0) > 0);
  if (withList.length === 0) return null;
  const sum = withList.reduce((a, s) => a + (s.environmentChecked?.length ?? 0) / s.environmentTotal!, 0);
  return sum / withList.length;
}

/**
 * O checklist cresce aos poucos: sugere um item novo só quando os atuais são
 * cumpridos em ≥ 80% nas sessões da última semana.
 */
export function shouldSuggestEnvironmentItem(
  sessions: SessionCore[],
  now: number,
  cfg: Config = defaultConfig,
): boolean {
  const e = cfg.environment;
  const since = now - e.windowDays * 86_400_000;
  const week = sessions.filter((s) => s.startedAt >= since && (s.environmentTotal ?? 0) > 0);
  if (week.length < e.minSessions) return false;
  const c = environmentCompliance(week);
  return c !== null && c >= e.complianceToGrow;
}
