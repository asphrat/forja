import { weekday, type DateKey } from './dates';

export type FreshStartReason = 'segunda' | 'dia1' | 'aniversario';

/** Regra 7: segunda-feira, dia 1 e aniversário são dias de recomeço. */
export function freshStartReasons(date: DateKey, birthday?: string): FreshStartReason[] {
  const out: FreshStartReason[] = [];
  if (birthday && birthday.slice(5) === date.slice(5)) out.push('aniversario');
  if (date.slice(8) === '01') out.push('dia1');
  if (weekday(date) === 1) out.push('segunda');
  return out;
}

export const isFreshStart = (date: DateKey, birthday?: string) =>
  freshStartReasons(date, birthday).length > 0;
