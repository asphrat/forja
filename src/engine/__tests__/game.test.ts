import { describe, expect, it } from 'vitest';
import { addDays, fromDateKey } from '../dates';
import {
  attributeLevel,
  attributePoints,
  dayCompletion,
  dayMissions,
  ghostComparison,
  levelInfo,
  milestonesReached,
  nextRank,
  pieceStage,
  rankFor,
  seasonDay,
  seasonEnd,
  seasonScore,
  streak,
  titleFor,
  totalXp,
  xpEvents,
  xpForLevel,
  type GameInput,
} from '../game';
import { noFrozen } from '../types';

const T = '2026-03-11'; // quarta-feira
const at = (date: string, h = 10) => {
  const d = fromDateKey(date);
  d.setHours(h);
  return d.getTime();
};
const base = (o: Partial<GameInput> = {}): GameInput => ({
  habits: [],
  logs: [],
  sessions: [],
  tasks: [],
  journal: [],
  frozen: noFrozen,
  seasons: [],
  ...o,
});

describe('níveis e títulos', () => {
  it('curva: 100 XP para o nível 2, +50 a cada nível', () => {
    expect(xpForLevel(1, 100, 50)).toBe(0);
    expect(xpForLevel(2, 100, 50)).toBe(100);
    expect(xpForLevel(3, 100, 50)).toBe(250);
    expect(xpForLevel(10, 100, 50)).toBe(2700);
  });
  it('nível a partir do XP', () => {
    expect(levelInfo(0)).toEqual({ level: 1, into: 0, span: 100 });
    expect(levelInfo(99).level).toBe(1);
    expect(levelInfo(100)).toEqual({ level: 2, into: 0, span: 150 });
    expect(levelInfo(260)).toEqual({ level: 3, into: 10, span: 200 });
    expect(levelInfo(-5).level).toBe(1);
  });
  it('atributo usa curva menor', () => {
    expect(attributeLevel(50).level).toBe(2);
  });
  it('títulos de ferreiro', () => {
    expect(titleFor(1)).toBe('Aprendiz');
    expect(titleFor(8)).toBe('Ferreiro');
    expect(titleFor(99)).toBe('Lenda da forja');
  });
});

describe('missões do dia', () => {
  const input = base({
    habits: [
      { id: 'a', state: 'minimo', startedOn: addDays(T, -3), area: 'corpo' },
      { id: 'b', state: 'crescendo', startedOn: T },
      { id: 'c', state: 'proposto' },
      { id: 'd', state: 'minimo', startedOn: addDays(T, 1) },
    ],
    logs: [{ habitId: 'a', date: T, status: 'minimo' }],
    tasks: [
      { id: 't1', category: 'Estudo', completedAt: at(T), isProof: true },
      { id: 't2', category: 'Casa', isProof: false },
    ],
    journal: [{ date: T, priorities: ['t1', 't2'] }],
  });
  it('junta hábitos já começados e prioridades do dia', () => {
    const m = dayMissions(input, T);
    expect(m.map((x) => x.id)).toEqual(['a', 'b', 't1', 't2']);
    expect(m.filter((x) => x.done).map((x) => x.id)).toEqual(['a', 't1']);
    expect(m[0].minimal).toBe(true);
  });
  it('fração feita e dia sem missões', () => {
    expect(dayCompletion(input, T)).toBe(0.5);
    expect(dayCompletion(base(), T)).toBeNull();
  });
  it('prioridade concluída depois do dia não conta naquele dia', () => {
    const later = { ...input, tasks: [{ id: 't1', category: 'Estudo', completedAt: at(addDays(T, 2)), isProof: true }] };
    expect(dayMissions(later, T).find((x) => x.id === 't1')?.done).toBe(false);
  });
});

describe('XP', () => {
  it('soma hábitos, sessões, tarefas, check-ins e transições', () => {
    const input = base({
      habits: [{ id: 'a', state: 'crescendo', startedOn: addDays(T, -20), area: 'mente', reachedGrowingOn: addDays(T, -1) }],
      logs: [
        { habitId: 'a', date: T, status: 'feito' },
        { habitId: 'a', date: addDays(T, -1), status: 'minimo' },
        { habitId: 'a', date: addDays(T, -2), status: 'pulado' },
      ],
      sessions: [
        { startedAt: at(T), actualMin: 25, completed: true, abandoned: false, endedAt: at(T, 11) },
        { startedAt: at(T), actualMin: 2, completed: true, abandoned: false, quickStart: true, endedAt: at(T, 11) },
        { startedAt: at(T), actualMin: 5, completed: false, abandoned: true, endedAt: at(T, 11) },
        { startedAt: at(T), actualMin: 1, completed: false, abandoned: true, endedAt: at(T, 11) },
        { startedAt: at(T), actualMin: 0, completed: false, abandoned: false }, // em andamento
      ],
      tasks: [
        { id: 't1', category: 'Estudo', completedAt: at(T), isProof: true },
        { id: 't2', category: 'Casa', completedAt: at(T), isProof: false },
      ],
      journal: [{ date: T, priorities: ['t1'], morningAt: 1, eveningAt: 2, review: 'bom dia' }],
    });
    const ev = xpEvents(input, T);
    // hábito 10 + 5, crescendo 30, sessão 10+5, rápida 3, encerrada 3, tarefa 15 + prioridade 10, check-ins 10, diário 5
    expect(totalXp(ev)).toBe(10 + 5 + 30 + 15 + 3 + 3 + 15 + 10 + 10 + 5);
    const attrs = attributePoints(ev);
    expect(attrs.mente).toBe(10 + 5 + 30 + 15 + 5);
    expect(attrs.foco).toBe(15 + 3 + 3);
    expect(attrs.constancia).toBe(10 + 5 + 30 + 10 + 10);
  });
  it('ignora eventos futuros e hábitos apagados', () => {
    const input = base({ logs: [{ habitId: 'x', date: T, status: 'feito' }] });
    expect(xpEvents(input, T)).toEqual([]);
    const fut = base({ habits: [{ id: 'a', state: 'minimo', startedOn: T }], logs: [{ habitId: 'a', date: addDays(T, 1), status: 'feito' }] });
    expect(xpEvents(fut, T)).toEqual([]);
  });
});

describe('sequência tolerante', () => {
  const run = (pattern: string, frozenIdx: number[] = []) => {
    // pattern: um caractere por dia terminando em T; '1' ativo, '0' perdido
    const start = addDays(T, -(pattern.length - 1));
    const active = (d: string) => pattern[Math.round((fromDateKey(d).getTime() - fromDateKey(start).getTime()) / 864e5)] === '1';
    const frozen = (d: string) => frozenIdx.includes(Math.round((fromDateKey(d).getTime() - fromDateKey(start).getTime()) / 864e5));
    return streak(active, frozen, start, T);
  };
  it('conta dias ativos seguidos', () => {
    expect(run('1111').current).toBe(4);
  });
  it('perdoa 1 dia perdido por semana', () => {
    expect(run('11011').current).toBe(4);
  });
  it('dois dias perdidos seguidos encerram', () => {
    const s = run('11100111');
    expect(s.current).toBe(3);
    expect(s.best).toBe(3);
  });
  it('segundo perdão dentro de 7 dias encerra', () => {
    expect(run('1101101').current).toBe(1);
  });
  it('segundo perdão depois de 7 dias vale', () => {
    expect(run('110111111011').current).toBe(10);
  });
  it('hoje não feito não quebra', () => {
    expect(run('1110').current).toBe(3);
  });
  it('dias congelados são ignorados', () => {
    expect(run('1100011', [2, 3, 4]).current).toBe(4);
  });
  it('sem histórico', () => {
    expect(streak(() => false, () => false, undefined, T)).toEqual({ current: 0, best: 0, graceAvailable: true });
  });
});

describe('temporada', () => {
  const start = addDays(T, -9); // hoje é o dia 10
  const habits = [{ id: 'a', state: 'minimo' as const, startedOn: start }];
  const logsFor = (days: number[]) => days.map((i) => ({ habitId: 'a', date: addDays(start, i), status: 'feito' as const }));
  it('dias e fim', () => {
    expect(seasonDay(start, T)).toBe(10);
    expect(seasonEnd(start)).toBe(addDays(start, 65));
  });
  it('pontuação = média de missões feitas por dia; hoje sem nada não conta', () => {
    const input = base({ habits, logs: logsFor([0, 1, 2, 3, 4, 5, 6, 7, 8]) });
    expect(seasonScore(input, start, T)).toBe(100);
    const half = base({ habits, logs: logsFor([0, 2, 4, 6, 8]) });
    expect(seasonScore(half, start, T)).toBe(56); // 5 de 9
    expect(seasonScore(base(), start, T)).toBeNull();
  });
  it('dias congelados não contam', () => {
    const input = base({ habits, logs: logsFor([0, 1, 2]), frozen: (d) => d > addDays(start, 2) });
    expect(seasonScore(input, start, T)).toBe(100);
  });
  it('ranks de metal do menos ao mais nobre', () => {
    expect(rankFor(null).id).toBe('ferro');
    expect(rankFor(39).id).toBe('ferro');
    expect(rankFor(40).id).toBe('cobre');
    expect(rankFor(55).id).toBe('prata');
    expect(rankFor(70).id).toBe('ouro');
    expect(rankFor(100).id).toBe('platina');
    expect(nextRank(60)?.id).toBe('ouro');
    expect(nextRank(90)).toBeNull();
  });
  it('estágio da peça vai de 0 a 5', () => {
    expect(pieceStage(T, T)).toBe(0);
    expect(pieceStage(addDays(T, -32), T)).toBe(3);
    expect(pieceStage(addDays(T, -65), T)).toBe(5);
    expect(pieceStage(addDays(T, -200), T)).toBe(5);
  });
  it('marco só vale bônus com metade dos dias ativos', () => {
    const good = base({ habits, logs: logsFor([0, 1, 2, 3]), seasons: [{ startDate: start }] });
    expect(milestonesReached(good, start, T)).toEqual([{ day: 7, date: addDays(start, 6), earned: true, xp: 25 }]);
    expect(totalXp(xpEvents(good, T))).toBe(40 + 25);
    const bad = base({ habits, logs: logsFor([0, 1, 2]), seasons: [{ startDate: start }] });
    expect(milestonesReached(bad, start, T)[0].earned).toBe(false);
  });
});

describe('rival fantasma', () => {
  const ev = (date: string, amount: number) => ({ date, source: 'habito' as const, amount, attributes: {} });
  it('compara com a temporada anterior no mesmo dia', () => {
    const prev = addDays(T, -80);
    const cur = addDays(T, -2); // dia 3
    const events = [ev(prev, 10), ev(addDays(prev, 2), 10), ev(addDays(prev, 3), 99), ev(cur, 5), ev(T, 5)];
    expect(ghostComparison(events, T, { startDate: cur }, { startDate: prev })).toEqual({ against: 'temporada', day: 3, you: 10, ghost: 20 });
  });
  it('sem temporada anterior, compara com a semana passada até o mesmo dia', () => {
    // T é quarta: semana = seg a qua
    const events = [ev(addDays(T, -2), 10), ev(T, 10), ev(addDays(T, -9), 7), ev(addDays(T, -6), 99)];
    expect(ghostComparison(events, T)).toEqual({ against: 'semana', day: 3, you: 20, ghost: 7 });
  });
});
