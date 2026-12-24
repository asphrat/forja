import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { addDays } from '../../engine/dates';
import { totalXp, xpEvents } from '../../engine/game';
import * as A from '../actions';
import { db, ForjaDB } from '../schema';

const answers: A.OnboardingAnswers = {
  name: 'Teste',
  goal: 'foco-para-estudar',
  wakeTime: '06:30',
  sleepTime: '23:00',
  distractingApps: [],
  difficulty: 'manter',
  tone: 'gentil',
  identityPhrase: 'Sou alguém que termina o que começa',
};

beforeEach(async () => {
  await A.resetAll();
  await A.completeOnboarding(answers);
});

describe('migração v1 → v2', () => {
  it('preenche área, início e marcos dos hábitos antigos', async () => {
    const name = 'forja-migracao';
    const old = new Dexie(name);
    old.version(1).stores({ habits: 'id, routineId, state, favorite' });
    await old.open();
    await old.table('habits').bulkPut([
      { id: 'h1', name: 'Mesa pronta', state: 'minimo', stateSince: '2026-01-05', createdOn: '2026-01-01' },
      { id: 'h2', name: 'Inventado', state: 'automatico', stateSince: '2026-02-01', createdOn: '2026-01-01' },
      { id: 'h3', name: 'Leitura', state: 'proposto', stateSince: '2026-01-01', createdOn: '2026-01-01' },
    ]);
    old.close();

    const upgraded = new ForjaDB(name);
    const hs = await upgraded.habits.toArray();
    const byId = Object.fromEntries(hs.map((h) => [h.id, h]));
    expect(byId.h1).toMatchObject({ area: 'mente', startedOn: '2026-01-01' });
    expect(byId.h2).toMatchObject({ startedOn: '2026-01-01', reachedGrowingOn: '2026-02-01', reachedAutomaticOn: '2026-02-01' });
    expect(byId.h2.area).toBeUndefined();
    expect(byId.h3.startedOn).toBeUndefined();
    expect(await upgraded.seasons.count()).toBe(0);
    upgraded.close();
  });
});

describe('Têmpera', () => {
  it('onboarding marca área e início do primeiro hábito', async () => {
    const [h] = await db.habits.toArray();
    expect(h).toMatchObject({ area: 'mente', startedOn: A.todayKey() });
  });

  it('modo jornada continua a Jornada atual', async () => {
    const id = await A.startSeason({ mode: 'jornada', areas: [] });
    expect(await db.seasons.get(id)).toMatchObject({ number: 1, journeyId: 'foco-para-estudar', startDate: A.todayKey() });
    expect((await A.currentSeason())?.id).toBe(id);
  });

  it('modo áreas monta um plano e propõe o primeiro hábito', async () => {
    await A.startSeason({ mode: 'areas', areas: ['corpo', 'sono'] });
    const s = await A.currentSeason();
    expect(s?.journeyId).toBe('tempera-1');
    const j = await db.journeys.get('tempera-1');
    expect(j?.steps.map((x) => x.habit.area)).toEqual(['corpo', 'sono', 'corpo', 'sono', 'corpo', 'sono']);
    const proposed = (await db.habits.toArray()).find((h) => h.state === 'proposto');
    expect(proposed).toMatchObject({ name: 'Mover o corpo', area: 'corpo', journeyId: 'tempera-1', journeyStep: 1 });
    expect(await A.acceptProposal(proposed!.id)).toBe('ok');
    expect((await db.habits.get(proposed!.id))?.startedOn).toBe(A.todayKey());
  });

  it('transições gravam a data do marco e rendem XP', async () => {
    const t = A.todayKey();
    const [h] = await db.habits.toArray();
    await db.habits.update(h.id, { stateSince: addDays(t, -14), startedOn: addDays(t, -14) });
    for (let i = 1; i <= 14; i++) await db.habitLogs.put({ habitId: h.id, date: addDays(t, -i), status: 'feito' });
    await A.evaluateHabits();
    expect((await db.habits.get(h.id))?.reachedGrowingOn).toBe(t);
    const xp = totalXp(xpEvents(await A.loadGameInput(), t));
    expect(xp).toBe(14 * 10 + 30);
  });

  it('fechar grava pontuação e rank', async () => {
    const id = await A.startSeason({ mode: 'jornada', areas: [] });
    const [h] = await db.habits.toArray();
    await db.habitLogs.put({ habitId: h.id, date: A.todayKey(), status: 'feito' });
    await A.closeSeason(id);
    expect(await db.seasons.get(id)).toMatchObject({ finalScore: 100, finalRank: 'platina' });
    expect(await A.currentSeason()).toBeUndefined();
  });
});
