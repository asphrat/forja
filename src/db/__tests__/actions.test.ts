import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { addDays } from '../../engine/dates';
import * as A from '../actions';
import { db } from '../schema';

const answers: A.OnboardingAnswers = {
  name: 'Teste',
  goal: 'manha-de-aco',
  wakeTime: '06:30',
  sleepTime: '23:00',
  distractingApps: ['Instagram'],
  difficulty: 'comecar',
  tone: 'direto',
  identityPhrase: 'Sou alguém que termina o que começa',
};

beforeEach(async () => {
  await A.resetAll();
  await A.completeOnboarding(answers);
});

describe('onboarding', () => {
  it('cria perfil, rotinas, jornada e o primeiro hábito em Mínimo', async () => {
    const p = await A.getProfile();
    expect(p?.sessionDurationMin).toBe(15);
    expect(await db.routines.count()).toBe(3);
    expect((await db.routines.get('noite'))?.time).toBe('22:00');
    const habits = await db.habits.toArray();
    expect(habits).toHaveLength(1);
    expect(habits[0]).toMatchObject({ state: 'minimo', journeyStep: 1, routineId: 'manha' });
    expect(await db.coachNotes.count()).toBe(2);
  });
});

describe('ciclo do hábito com a Jornada', () => {
  it('progride até Automático, libera a próxima etapa e respeita um hábito por rotina', async () => {
    const t = A.todayKey();
    const [h] = await db.habits.toArray();
    await db.habits.update(h.id, { state: 'crescendo', stateSince: addDays(t, -21) });
    for (let i = 1; i <= 21; i++) await db.habitLogs.put({ habitId: h.id, date: addDays(t, -i), status: 'feito' });
    await A.evaluateHabits();

    expect((await db.habits.get(h.id))?.state).toBe('automatico');
    const proposed = (await db.habits.toArray()).find((x) => x.state === 'proposto');
    expect(proposed?.journeyStep).toBe(2);
    expect((await db.journeyProgress.get('manha-de-aco'))?.currentStep).toBe(2);

    expect(await A.acceptProposal(proposed!.id)).toBe('ok');
    expect((await db.habits.get(proposed!.id))?.state).toBe('minimo');

    // Próxima etapa (pedida à força) fica Proposta; aceitar é barrado pela regra 1.
    const third = await A.releaseNextStep('manha-de-aco', true);
    expect(third?.journeyStep).toBe(3);
    expect(await A.acceptProposal(third!.id)).toBe('rotina_ocupada');
  });

  it('modo férias congela os dias', async () => {
    const [h] = await db.habits.toArray();
    const t = A.todayKey();
    await db.habits.update(h.id, { stateSince: addDays(t, -5) });
    await db.profile.update('me', { vacations: [{ start: addDays(t, -4) }] });
    await A.evaluateHabits();
    expect((await db.habits.get(h.id))?.state).toBe('minimo');
    await db.profile.update('me', { vacations: [] });
    await A.evaluateHabits();
    expect((await db.habits.get(h.id))?.state).toBe('recuperacao');
  });
});

describe('sessões e tarefas', () => {
  it('sessão soma no tempo real da tarefa e conta como prova', async () => {
    const task = await A.addTask({ title: 'Estudar', category: 'Estudo', predictedMin: 10, predictedBoredom: 8 });
    const id = await A.startSession({ taskId: task.id, goal: 'Cap. 1', level: 'leve', plannedMin: 25, ritualDone: true, environmentChecked: [], environmentTotal: 2 });
    await db.focusSessions.update(id, { startedAt: Date.now() - 20 * 60_000 });
    await A.endSession(id, 'concluida');
    await A.completeTask(task.id, { actualBoredom: 4 });
    const stats = A.toTaskStats(await db.tasks.toArray(), await db.focusSessions.toArray());
    expect(stats[0].completed).toBe(true);
    expect(stats[0].actualMin).toBeCloseTo(20, 0);
  });

  it('5 sessões boas aumentam a duração', async () => {
    await db.profile.update('me', { lastDurationAdjustAt: 0 });
    for (let i = 0; i < 5; i++) {
      const id = await A.startSession({ goal: 'x', level: 'leve', plannedMin: 15, ritualDone: false, environmentChecked: [], environmentTotal: 0 });
      await A.endSession(id, 'concluida');
      const r = await A.rateSession(id, 5);
      if (i === 4) expect(r?.change).toBe('aumentou');
    }
    expect((await A.getProfile())?.sessionDurationMin).toBe(20);
  });
});

describe('backup', () => {
  it('exporta e importa tudo', async () => {
    await A.addTask({ title: 'X', category: 'Casa' });
    const dump = JSON.parse(JSON.stringify(await A.exportAll()));
    await A.resetAll();
    expect(await db.tasks.count()).toBe(0);
    await A.importAll(dump);
    expect(await db.tasks.count()).toBe(1);
    expect(await db.habits.count()).toBe(1);
    await expect(A.importAll({ app: 'outro' })).rejects.toThrow();
  });
});
