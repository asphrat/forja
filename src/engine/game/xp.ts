import { config as defaultConfig, type Config } from '../config';
import { toDateKey, type DateKey } from '../dates';
import { milestonesReached } from './season';
import { AREA_ATTRIBUTE, type Attribute, type GameInput, type XpEvent } from './types';

/**
 * Todos os eventos de XP, calculados a partir dos dados (nada é gravado à parte):
 * assim backup, importação e correções de registro refletem no XP sem migração.
 * Só dá XP por fazer algo; nunca por tempo de tela evitado.
 */
export function xpEvents(input: GameInput, today: DateKey, cfg: Config = defaultConfig): XpEvent[] {
  const x = cfg.game.xp;
  const out: XpEvent[] = [];
  const habits = new Map(input.habits.map((h) => [h.id, h]));
  const withArea = (habitId: string, amount: number): Partial<Record<Attribute, number>> => {
    const area = habits.get(habitId)?.area;
    const attrs: Partial<Record<Attribute, number>> = { constancia: amount };
    if (area) attrs[AREA_ATTRIBUTE[area]] = (attrs[AREA_ATTRIBUTE[area]] ?? 0) + amount;
    return attrs;
  };

  for (const l of input.logs) {
    if (!habits.has(l.habitId) || l.date > today) continue;
    if (l.status === 'feito') out.push({ date: l.date, source: 'habito', amount: x.habitFull, attributes: withArea(l.habitId, x.habitFull) });
    if (l.status === 'minimo') out.push({ date: l.date, source: 'habito_minimo', amount: x.habitMinimal, attributes: withArea(l.habitId, x.habitMinimal) });
  }

  for (const h of input.habits) {
    if (h.reachedGrowingOn) out.push({ date: h.reachedGrowingOn, source: 'crescendo', amount: x.habitGrowing, attributes: withArea(h.id, x.habitGrowing) });
    if (h.reachedAutomaticOn) out.push({ date: h.reachedAutomaticOn, source: 'automatico', amount: x.habitAutomatic, attributes: withArea(h.id, x.habitAutomatic) });
  }

  for (const s of input.sessions) {
    if (!s.endedAt) continue;
    const date = toDateKey(new Date(s.startedAt));
    let amount = 0;
    if (s.completed && !s.quickStart) amount = x.sessionBase + Math.floor(s.actualMin / x.sessionMinutesPerPoint);
    else if ((s.completed && s.quickStart) || s.actualMin >= 2) amount = x.smallSession;
    if (amount > 0) out.push({ date, source: 'sessao', amount, attributes: { foco: amount } });
  }

  const priorityOn = new Map<string, DateKey>();
  for (const j of input.journal) for (const id of j.priorities) if (!priorityOn.has(id) || j.date < priorityOn.get(id)!) priorityOn.set(id, j.date);
  for (const t of input.tasks) {
    if (!t.completedAt || !t.isProof) continue;
    const date = toDateKey(new Date(t.completedAt));
    const attr: Attribute = t.category.toLowerCase() === 'estudo' ? 'mente' : 'foco';
    out.push({ date, source: 'tarefa', amount: x.taskProof, attributes: { [attr]: x.taskProof } });
    const p = priorityOn.get(t.id);
    if (p && p <= date) out.push({ date, source: 'prioridade', amount: x.priorityBonus, attributes: { constancia: x.priorityBonus } });
  }

  for (const j of input.journal) {
    if (j.morningAt) out.push({ date: j.date, source: 'checkin', amount: x.checkin, attributes: { constancia: x.checkin } });
    if (j.eveningAt) out.push({ date: j.date, source: 'checkin', amount: x.checkin, attributes: { constancia: x.checkin } });
    if (j.eveningAt && j.review?.trim()) out.push({ date: j.date, source: 'diario', amount: x.journalLine, attributes: { mente: x.journalLine } });
  }

  for (const s of input.seasons) {
    for (const m of milestonesReached(input, s.startDate, today, cfg)) {
      if (m.earned) out.push({ date: m.date, source: 'marco', amount: m.xp, attributes: { constancia: m.xp } });
    }
  }

  return out.filter((e) => e.date <= today);
}

export const totalXp = (events: XpEvent[]) => events.reduce((a, e) => a + e.amount, 0);

export function xpBetween(events: XpEvent[], from: DateKey, to: DateKey) {
  return events.filter((e) => e.date >= from && e.date <= to).reduce((a, e) => a + e.amount, 0);
}

export function attributePoints(events: XpEvent[]): Record<Attribute, number> {
  const out: Record<Attribute, number> = { foco: 0, constancia: 0, corpo: 0, mente: 0 };
  for (const e of events) for (const [k, v] of Object.entries(e.attributes)) out[k as Attribute] += v ?? 0;
  return out;
}
