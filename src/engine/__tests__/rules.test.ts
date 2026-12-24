import { describe, expect, it } from 'vitest';
import { bandOf, bestBands, bestLocations, ritualEffect } from '../bestTimes';
import { fill, hasGuilt, renderMessage, type MessageBank, type MessageKey } from '../coach';
import { environmentCompliance, shouldSuggestEnvironmentItem } from '../environment';
import { focusMinutes, focusScore } from '../focusScore';
import { freshStartReasons, isFreshStart } from '../freshStart';
import { canStartNewHabit, nextJourneyStep, type JourneyDef } from '../journey';
import { suggestDuration } from '../sessionDifficulty';
import { isStuck } from '../stuckTask';
import type { SessionCore } from '../types';
import gentil from '../../content/messages/gentil.json';
import direto from '../../content/messages/direto.json';
import zoeira from '../../content/messages/zoeira.json';

const DAY = 86_400_000;
const NOW = new Date(2026, 2, 10, 20, 0).getTime();
const session = (o: Partial<SessionCore> = {}): SessionCore => ({
  startedAt: NOW - DAY,
  plannedMin: 25,
  actualMin: 25,
  completed: true,
  abandoned: false,
  rating: 5,
  ...o,
});

describe('regra 1: um hábito em construção por rotina', () => {
  const habits = [
    { id: 'a', routineId: 'manha', state: 'automatico' as const, journeyStep: 1 },
    { id: 'b', routineId: 'manha', state: 'crescendo' as const, journeyStep: 2 },
    { id: 'c', routineId: 'noite', state: 'automatico' as const },
  ];
  it('bloqueia rotina com hábito em Mínimo, Crescendo ou Recuperação', () => {
    expect(canStartNewHabit('manha', habits)).toBe(false);
    expect(canStartNewHabit('manha', [{ ...habits[1], state: 'recuperacao' }])).toBe(false);
    expect(canStartNewHabit('noite', habits)).toBe(true);
  });
  const journey: JourneyDef = {
    id: 'j',
    title: 'J',
    description: '',
    goal: 'manha',
    steps: [1, 2, 3].map((order) => ({
      order,
      why: '',
      habit: { name: `h${order}`, anchor: '', trigger: '', minimal: '', full: '', durationMin: 2, period: 'manha' },
    })),
  };
  it('libera a próxima etapa só quando as liberadas estão Automáticas', () => {
    expect(nextJourneyStep(journey, 2, habits)).toBeNull();
    const done = habits.map((h) => ({ ...h, state: 'automatico' as const }));
    expect(nextJourneyStep(journey, 2, done)?.order).toBe(3);
  });
  it('libera antes se o usuário pedir', () => {
    expect(nextJourneyStep(journey, 2, habits, true)?.order).toBe(3);
  });
  it('null quando a Jornada acabou', () => {
    expect(nextJourneyStep(journey, 3, [], true)).toBeNull();
  });
});

describe('regra 2: dificuldade adaptativa', () => {
  const five = (o: Partial<SessionCore> = {}) =>
    Array.from({ length: 5 }, (_, i) => session({ startedAt: NOW - (5 - i) * 3_600_000, ...o }));
  it('+5 min com 5 sessões seguidas concluídas e bem avaliadas', () => {
    expect(suggestDuration(25, five(), NOW)).toEqual({ durationMin: 30, change: 'aumentou' });
  });
  it('não aumenta se uma das 5 foi mal avaliada', () => {
    const s = five();
    s[2].rating = 3;
    expect(suggestDuration(25, s, NOW).change).toBeNull();
  });
  it('só conta sessões depois do último ajuste', () => {
    expect(suggestDuration(30, five(), NOW, NOW - 2 * 3_600_000).change).toBeNull();
  });
  it('−5 min e nível leve com taxa abaixo de 60% na semana', () => {
    const s = [
      session({ completed: false, abandoned: true }),
      session({ completed: false, abandoned: true }),
      session(),
    ];
    expect(suggestDuration(25, s, NOW)).toEqual({ durationMin: 20, change: 'reduziu', suggestLevel: 'leve' });
  });
  it('precisa de pelo menos 3 sessões na semana para reduzir', () => {
    expect(suggestDuration(25, [session({ completed: false, abandoned: true })], NOW).change).toBeNull();
  });
  it('ignora sessões com mais de uma semana', () => {
    const old = Array.from({ length: 4 }, () => session({ startedAt: NOW - 9 * DAY, completed: false, abandoned: true }));
    expect(suggestDuration(25, old, NOW).change).toBeNull();
  });
  it('respeita mínimo e máximo', () => {
    expect(suggestDuration(120, five(), NOW)).toEqual({ durationMin: 120, change: null });
    const bad = Array.from({ length: 3 }, () => session({ completed: false, abandoned: true }));
    expect(suggestDuration(10, bad, NOW).durationMin).toBe(10);
  });
});

describe('regra 3: melhores horários e locais', () => {
  const at = (h: number, rating: number, o: Partial<SessionCore> = {}) =>
    session({ startedAt: new Date(2026, 2, 1, h, 30).getTime(), rating, ...o });
  it('faixa de horário', () => {
    expect(bandOf(new Date(2026, 0, 1, 9, 0).getTime()).id).toBe('manha');
    expect(bandOf(new Date(2026, 0, 1, 23, 59).getTime()).id).toBe('noite');
  });
  it('ordena faixas pela nota e exige 3 sessões', () => {
    const s = [at(7, 5), at(7, 4), at(7, 5), at(15, 2), at(15, 3), at(15, 2), at(10, 5), at(10, 5)];
    const b = bestBands(s);
    expect(b.map((x) => x.key)).toEqual(['cedo', 'tarde']);
    expect(b[0].avgRating).toBeCloseTo(14 / 3);
  });
  it('locais e efeito do ritual', () => {
    const s = [
      ...[5, 4, 5].map((r) => at(9, r, { location: 'Escritório', ritualDone: true })),
      ...[3, 4, 3].map((r) => at(9, r, { location: 'Sala', ritualDone: false })),
    ];
    expect(bestLocations(s)[0].key).toBe('Escritório');
    expect(ritualEffect(s)).toBeCloseTo(14 / 3 - 10 / 3);
    expect(ritualEffect(s.slice(0, 3))).toBeNull();
  });
});

describe('regra 4: tarefa travada', () => {
  it('dispara com 2 adiamentos', () => {
    expect(isStuck({ postpones: 1, completed: false })).toBe(false);
    expect(isStuck({ postpones: 2, completed: false })).toBe(true);
    expect(isStuck({ postpones: 5, completed: true })).toBe(false);
  });
  it('não pergunta de novo até mais 2 adiamentos', () => {
    expect(isStuck({ postpones: 3, completed: false, stuckPromptedAtPostpones: 2 })).toBe(false);
    expect(isStuck({ postpones: 4, completed: false, stuckPromptedAtPostpones: 2 })).toBe(true);
  });
});

describe('regra 7: datas de recomeço', () => {
  it('segunda, dia 1 e aniversário', () => {
    expect(freshStartReasons('2026-03-02')).toEqual(['segunda']); // segunda-feira
    expect(freshStartReasons('2026-04-01')).toEqual(['dia1']);
    expect(freshStartReasons('2026-06-01', '1990-06-01')).toEqual(['aniversario', 'dia1', 'segunda']);
    expect(isFreshStart('2026-03-04')).toBe(false);
  });
});

describe('Focus Score', () => {
  it('concluídas ÷ (concluídas + abandonadas)', () => {
    expect(focusScore([session(), session(), session({ completed: false, abandoned: true })])).toBe(67);
    expect(focusScore([])).toBeNull();
    expect(focusMinutes([session({ actualMin: 10.4 }), session({ actualMin: 20 })])).toBe(30);
  });
});

describe('checklist de ambiente cresce aos poucos', () => {
  const s = (checked: number, total = 2) =>
    session({ environmentChecked: Array(checked).fill('x'), environmentTotal: total });
  it('sugere item novo com ≥80% de cumprimento na semana', () => {
    expect(shouldSuggestEnvironmentItem([s(2), s(2), s(1)], NOW)).toBe(true); // 83%
    expect(shouldSuggestEnvironmentItem([s(2), s(1), s(1)], NOW)).toBe(false); // 67%
  });
  it('precisa de 3 sessões com checklist', () => {
    expect(shouldSuggestEnvironmentItem([s(2), s(2)], NOW)).toBe(false);
    expect(environmentCompliance([session()])).toBeNull();
  });
});

describe('regra 8: tom e modelos de mensagem', () => {
  const banks = { gentil, direto, zoeira } as Record<string, MessageBank>;
  const keys = Object.keys(gentil) as MessageKey[];
  it('todos os tons têm todas as chaves', () => {
    for (const bank of Object.values(banks)) expect(Object.keys(bank).sort()).toEqual([...keys].sort());
  });
  it('nenhum modelo tem tom de culpa', () => {
    for (const bank of Object.values(banks))
      for (const list of Object.values(bank)) for (const t of list) expect(hasGuilt(t), t).toBe(false);
    expect(hasGuilt('Que fracasso')).toBe(true);
  });
  it('preenche variáveis', () => {
    expect(fill('Oi {nome}, {x}', { nome: 'Ana' })).toBe('Oi Ana, {x}');
    expect(renderMessage(banks.direto, 'habito_aceito', { habito: 'Ler' }, () => 0)).toBe('Ler: começa hoje, versão mínima.');
  });
});

describe('plano da Têmpera pelas áreas', () => {
  it('intercala as áreas e limita o número de etapas', async () => {
    const { buildAreaJourney } = await import('../journey');
    const mk = (p: string, n: number) => ({
      habits: Array.from({ length: n }, (_, i) => ({
        name: `${p}${i + 1}`, anchor: '', trigger: '', minimal: '', full: '', durationMin: 1, period: 'manha' as const, why: 'w',
      })),
    });
    const j = buildAreaJourney('t1', 'Têmpera 1', [mk('a', 3), mk('b', 1), mk('c', 3)], 6);
    expect(j.steps.map((s) => s.habit.name)).toEqual(['a1', 'b1', 'c1', 'a2', 'c2', 'a3']);
    expect(j.steps.map((s) => s.order)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(j.steps[0].why).toBe('w');
    expect(buildAreaJourney('t', 'T', [mk('a', 2)], 6).steps).toHaveLength(2);
  });
});
