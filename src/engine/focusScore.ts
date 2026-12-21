import type { SessionCore } from './types';

/**
 * Focus Score (versão PWA, sem medir outros apps):
 * sessões concluídas ÷ (concluídas + abandonadas) × 100. Null sem sessões.
 */
export function focusScore(sessions: SessionCore[]): number | null {
  const done = sessions.filter((s) => s.completed).length;
  const quit = sessions.filter((s) => s.abandoned && !s.completed).length;
  if (done + quit === 0) return null;
  return Math.round((done / (done + quit)) * 100);
}

export const focusMinutes = (sessions: SessionCore[]) =>
  Math.round(sessions.reduce((a, s) => a + s.actualMin, 0));
