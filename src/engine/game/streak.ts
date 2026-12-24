import { config as defaultConfig, type Config } from '../config';
import { addDays, diffDays, type DateKey } from '../dates';

export interface StreakInfo {
  /** Dias ativos na sequência atual. */
  current: number;
  best: number;
  /** Se hoje um dia perdido ainda seria perdoado. */
  graceAvailable: boolean;
}

/**
 * Sequência tolerante: conta dias ativos seguidos. Um dia perdido é perdoado
 * (não quebra a sequência, mas também não conta) se não houve outro perdão
 * nos últimos 7 dias. Dois dias perdidos seguidos, ou um segundo dentro da
 * janela, encerram a sequência. Dias congelados são ignorados.
 * Hoje só conta se já estiver ativo (o dia ainda não acabou).
 */
export function streak(
  isActive: (d: DateKey) => boolean,
  isFrozen: (d: DateKey) => boolean,
  firstDay: DateKey | undefined,
  today: DateKey,
  cfg: Config = defaultConfig,
): StreakInfo {
  if (!firstDay || firstDay > today) return { current: 0, best: 0, graceAvailable: true };
  const window = cfg.game.streakGraceWindowDays;
  let current = 0;
  let best = 0;
  let lastGrace: DateKey | null = null;
  let prevMissed = false;

  for (let d = firstDay; d <= today; d = addDays(d, 1)) {
    if (isFrozen(d)) continue;
    if (isActive(d)) {
      current++;
      prevMissed = false;
    } else if (d === today) {
      break; // hoje ainda pode virar ativo
    } else {
      const canForgive = current > 0 && !prevMissed && (lastGrace === null || diffDays(lastGrace, d) >= window);
      if (canForgive) {
        lastGrace = d;
        prevMissed = true;
      } else {
        current = 0;
        lastGrace = null;
        prevMissed = false;
      }
    }
    best = Math.max(best, current);
  }
  const graceAvailable = lastGrace === null || diffDays(lastGrace, today) >= window;
  return { current, best, graceAvailable };
}
