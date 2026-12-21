import { describe, expect, it } from 'vitest';
import { addDays } from '../dates';
import { acceptHabit, consistency, eligibleDays, evaluateHabit, habitStrength } from '../habitState';
import type { HabitLogCore, HabitLogStatus } from '../types';

const T = '2026-03-01';
/** Registros para os n dias antes de `end` (exclusivo), do mais antigo ao mais novo. */
function days(end: string, pattern: (HabitLogStatus | null)[]): HabitLogCore[] {
  const out: HabitLogCore[] = [];
  pattern.forEach((s, i) => {
    if (s) out.push({ date: addDays(end, -(pattern.length - i)), status: s });
  });
  return out;
}
const rep = <X,>(x: X, n: number) => Array<X>(n).fill(x);

describe('acceptHabit', () => {
  it('Proposto → Mínimo ao aceitar', () => {
    const r = acceptHabit({ state: 'proposto', stateSince: '2026-01-01' }, T);
    expect(r).toMatchObject({ state: 'minimo', stateSince: T, transition: { reason: 'aceito' } });
  });
  it('não muda hábito que não está proposto', () => {
    expect(acceptHabit({ state: 'minimo', stateSince: T }, T)).toBeNull();
  });
});

describe('eligibleDays', () => {
  it('hoje só conta se já foi feito; dia sem registro conta como perdido', () => {
    const logs = days(T, ['feito', null]);
    expect(eligibleDays(logs, '2026-01-01', T, 2)).toEqual(['perdido', 'feito']);
    expect(eligibleDays([...logs, { date: T, status: 'minimo' }], '2026-01-01', T, 10)[0]).toBe('feito');
  });
  it('pula dias congelados (registro ou modo férias)', () => {
    const logs = days(T, ['feito', 'congelado', 'feito']);
    expect(eligibleDays(logs, addDays(T, -3), T, 10)).toEqual(['feito', 'feito']);
    const frozen = (d: string) => d === addDays(T, -1);
    expect(eligibleDays(days(T, ['feito', null]), addDays(T, -2), T, 10, frozen)).toEqual(['feito']);
  });
  it('não olha antes de entrar no estado', () => {
    expect(eligibleDays([], addDays(T, -2), T, 10)).toHaveLength(2);
  });
});

describe('Mínimo → Crescendo (≥80% em 14 dias)', () => {
  const since = addDays(T, -14);
  it('sobe com 12 de 14 dias feitos (86%) e só com perdas espalhadas', () => {
    const p = [...rep('feito' as const, 5), null, ...rep('feito' as const, 5), 'pulado' as const, 'feito' as const, 'feito' as const];
    const r = evaluateHabit({ state: 'minimo', stateSince: since }, days(T, p), T);
    expect(r).toMatchObject({ state: 'crescendo', stateSince: T, transition: { reason: 'consistente' } });
  });
  it('a versão mínima conta como feito', () => {
    const r = evaluateHabit({ state: 'minimo', stateSince: since }, days(T, rep('minimo', 14)), T);
    expect(r?.state).toBe('crescendo');
  });
  it('fica com 11 de 14 (78%)', () => {
    const p = [null, 'feito', null, 'feito', null, ...rep('feito', 9)] as (HabitLogStatus | null)[];
    expect(evaluateHabit({ state: 'minimo', stateSince: since }, days(T, p), T)).toBeNull();
  });
  it('não sobe antes de ter 14 dias válidos no estado', () => {
    const r = evaluateHabit({ state: 'minimo', stateSince: addDays(T, -13) }, days(T, rep('feito', 13)), T);
    expect(r).toBeNull();
  });
  it('dias de férias esticam a janela em vez de contar como perdidos', () => {
    const p = [...rep('feito', 7), ...rep('congelado', 5), ...rep('feito', 7)] as HabitLogStatus[];
    const r = evaluateHabit({ state: 'minimo', stateSince: addDays(T, -19) }, days(T, p), T);
    expect(r?.state).toBe('crescendo');
  });
});

describe('Crescendo → Automático (≥85% em 21 dias)', () => {
  const since = addDays(T, -21);
  it('sobe com 18 de 21 (86%)', () => {
    const p = [null, ...rep('feito', 6), null, ...rep('feito', 6), null, ...rep('feito', 6)] as (HabitLogStatus | null)[];
    const r = evaluateHabit({ state: 'crescendo', stateSince: since }, days(T, p), T);
    expect(r).toMatchObject({ state: 'automatico', transition: { reason: 'automatizado' } });
  });
  it('fica com 17 de 21 (81%)', () => {
    const p = [null, null, ...rep('feito', 5), null, ...rep('feito', 6), null, ...rep('feito', 6)] as (HabitLogStatus | null)[];
    expect(evaluateHabit({ state: 'crescendo', stateSince: since }, days(T, p), T)).toBeNull();
  });
});

describe('Recuperação', () => {
  it('Mínimo → Recuperação com 2 dias seguidos perdidos', () => {
    const r = evaluateHabit({ state: 'minimo', stateSince: addDays(T, -5) }, days(T, ['feito', 'feito', 'feito', null, 'pulado']), T);
    expect(r).toMatchObject({ state: 'recuperacao', transition: { reason: 'dias_perdidos' } });
  });
  it('Crescendo → Recuperação também', () => {
    const r = evaluateHabit({ state: 'crescendo', stateSince: addDays(T, -5) }, days(T, ['feito', 'feito', 'feito', null, null]), T);
    expect(r?.state).toBe('recuperacao');
  });
  it('1 dia perdido não leva à recuperação', () => {
    const r = evaluateHabit({ state: 'minimo', stateSince: addDays(T, -5) }, days(T, ['feito', null, 'feito', 'feito', null]), T);
    expect(r).toBeNull();
  });
  it('hoje ainda não feito não conta como perdido', () => {
    const r = evaluateHabit({ state: 'minimo', stateSince: addDays(T, -3) }, days(T, ['feito', 'feito', null]), T);
    expect(r).toBeNull();
  });
  it('perdas antes de entrar no estado não contam', () => {
    const r = evaluateHabit({ state: 'minimo', stateSince: T }, days(T, [null, null]), T);
    expect(r).toBeNull();
  });
  it('recuperação tem prioridade sobre progresso', () => {
    // 14 dias com 12 feitos, mas os 2 últimos perdidos.
    const p = [...rep('feito', 12), null, null] as (HabitLogStatus | null)[];
    expect(evaluateHabit({ state: 'minimo', stateSince: addDays(T, -14) }, days(T, p), T)?.state).toBe('recuperacao');
  });
  it('Recuperação → Mínimo com 3 dias seguidos feitos', () => {
    const r = evaluateHabit({ state: 'recuperacao', stateSince: addDays(T, -3) }, days(T, ['feito', 'minimo', 'feito']), T);
    expect(r).toMatchObject({ state: 'minimo', transition: { reason: 'recuperado' } });
  });
  it('hoje feito conta para sair da recuperação', () => {
    const logs = [...days(T, ['feito', 'feito']), { date: T, status: 'feito' as const }];
    expect(evaluateHabit({ state: 'recuperacao', stateSince: addDays(T, -2) }, logs, T)?.state).toBe('minimo');
  });
  it('fica em recuperação se a sequência é quebrada', () => {
    const r = evaluateHabit({ state: 'recuperacao', stateSince: addDays(T, -4) }, days(T, ['feito', 'feito', null, 'feito']), T);
    expect(r).toBeNull();
  });
});

describe('estados terminais', () => {
  it('Automático e Proposto não mudam sozinhos', () => {
    expect(evaluateHabit({ state: 'automatico', stateSince: addDays(T, -9) }, [], T)).toBeNull();
    expect(evaluateHabit({ state: 'proposto', stateSince: addDays(T, -9) }, [], T)).toBeNull();
  });
});

describe('consistency e força do hábito', () => {
  it('consistency é null sem dias suficientes', () => {
    expect(consistency([], T, T, 14)).toBeNull();
  });
  it('força usa a janela de 21 dias e não exige sequência', () => {
    const p = rep('feito', 21).map((s, i) => (i % 3 === 0 ? null : s)) as (HabitLogStatus | null)[];
    expect(habitStrength(days(T, p), '2025-01-01', T)).toBeCloseTo(14 / 21);
  });
  it('força ignora dias antes da criação e é null sem dias', () => {
    expect(habitStrength(days(T, ['feito', 'feito']), addDays(T, -2), T)).toBe(1);
    expect(habitStrength([], T, T)).toBeNull();
  });
});
