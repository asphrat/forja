/**
 * Ações do app: ligam o banco (Dexie) ao motor puro (src/engine).
 * As telas chamam estas funções; nenhuma regra de negócio mora aqui.
 */
import { JOURNEYS, MESSAGES, DEFAULT_CATEGORIES } from '../content';
import { areaById } from '../content/areas';
import { isProof } from '../engine/prediction';
import { rankFor, seasonScore, type Area, type GameInput } from '../engine/game';
import { buildAreaJourney } from '../engine/journey';
import { renderMessage, type MessageBank, type MessageKey, type MessageVars } from '../engine/coach';
import { config } from '../engine/config';
import { addDays, toDateKey, type DateKey } from '../engine/dates';
import { acceptHabit, evaluateHabit } from '../engine/habitState';
import { canStartNewHabit, nextJourneyStep, type JourneyDef, type JourneyStep } from '../engine/journey';
import { suggestDuration } from '../engine/sessionDifficulty';
import type { CoachTone, FrozenFn, HabitLogStatus, Period, SessionLevel, TaskStats } from '../engine/types';
import { db, TABLES, type Difficulty, type FocusSession, type Habit, type Profile, type Task } from './schema';

export const uid = () => crypto.randomUUID();
export const todayKey = () => toDateKey(new Date());

// ---------- Perfil e mensagens ----------

export const getProfile = () => db.profile.get('me');

export function frozenFn(profile?: Profile): FrozenFn {
  const v = profile?.vacations ?? [];
  return (d) => v.some((x) => d >= x.start && (!x.end || d <= x.end));
}

export const isOnVacation = (profile?: Profile) => !!profile?.vacations.some((v) => !v.end);

export function bankFor(profile?: Profile): MessageBank {
  const tone: CoachTone = profile?.tone ?? 'gentil';
  const custom = profile?.customMessages?.[tone] ?? {};
  return { ...MESSAGES[tone], ...custom } as MessageBank;
}

export function message(profile: Profile | undefined, key: MessageKey, vars: MessageVars = {}) {
  return renderMessage(bankFor(profile), key, { nome: profile?.name ?? '', ...vars });
}

export async function addNote(key: MessageKey, vars: MessageVars = {}) {
  const profile = await getProfile();
  const text = message(profile, key, vars);
  if (text) await db.coachNotes.add({ createdAt: Date.now(), key, text, seen: 0 });
}

export const dismissNote = (id: number) => db.coachNotes.update(id, { seen: 1 });

export async function updateProfile(patch: Partial<Profile>) {
  await db.profile.update('me', patch);
}

// ---------- Onboarding ----------

export interface OnboardingAnswers {
  name: string;
  goal: string; // id da Jornada
  wakeTime: string;
  sleepTime: string;
  distractingApps: string[];
  difficulty: Difficulty;
  tone: CoachTone;
  identityPhrase: string;
  birthday?: DateKey;
}

const minus = (t: string, min: number) => {
  const [h, m] = t.split(':').map(Number);
  const total = (((h * 60 + m - min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

export const journeyById = (id: string) => JOURNEYS.find((j) => j.id === id) ?? JOURNEYS[0];

function habitFromStep(step: JourneyStep, journey: JourneyDef, state: Habit['state'], order: number): Habit {
  const t = todayKey();
  return {
    id: uid(),
    routineId: step.habit.period,
    name: step.habit.name,
    anchor: step.habit.anchor,
    trigger: step.habit.trigger,
    minimal: step.habit.minimal,
    full: step.habit.full,
    durationMin: step.habit.durationMin,
    state,
    stateSince: t,
    favorite: false,
    createdOn: t,
    order,
    why: step.why,
    journeyId: journey.id,
    journeyStep: step.order,
    area: step.habit.area,
    ...(state !== 'proposto' ? { startedOn: t } : {}),
  };
}

export async function completeOnboarding(a: OnboardingAnswers) {
  const journey = journeyById(a.goal);
  const first = journey.steps[0];
  await db.transaction('rw', [db.profile, db.routines, db.journeys, db.journeyProgress, db.habits], async () => {
    await db.profile.put({
      id: 'me',
      ...a,
      ritual: { movement: '10 respirações fundas', environment: true, intention: true },
      environmentChecklist: ['Celular longe', 'Água na mesa'],
      locations: ['Escritório', 'Mesa da sala'],
      categories: DEFAULT_CATEGORIES,
      vacations: [],
      sessionDurationMin: a.difficulty === 'comecar' ? 15 : config.session.defaultDurationMin,
      lastDurationAdjustAt: Date.now(),
      customMessages: {},
      onboardedAt: Date.now(),
    });
    await db.routines.bulkPut([
      { id: 'manha', name: 'Manhã', period: 'manha', time: a.wakeTime },
      { id: 'tarde', name: 'Tarde', period: 'tarde', time: '14:00' },
      { id: 'noite', name: 'Noite', period: 'noite', time: minus(a.sleepTime, 60) },
    ]);
    await db.journeys.bulkPut(JOURNEYS);
    await db.journeyProgress.put({ journeyId: journey.id, currentStep: 1, startedAt: Date.now() });
    // O onboarding vale como aceite: o primeiro hábito já entra em Mínimo.
    await db.habits.put(habitFromStep(first, journey, 'minimo', 0));
  });
  await addNote('boas_vindas');
  await addNote('habito_aceito', { habito: first.habit.name });
}

// ---------- Hábitos e Jornadas ----------

export async function logHabit(habitId: string, status: HabitLogStatus, date: DateKey = todayKey()) {
  await db.habitLogs.put({ habitId, date, status });
  await evaluateHabits();
}

export async function undoHabitLog(habitId: string, date: DateKey = todayKey()) {
  await db.habitLogs.delete([habitId, date]);
}

/** Roda a máquina de estados para todos os hábitos (na abertura e a cada registro). */
export async function evaluateHabits(today: DateKey = todayKey()) {
  const profile = await getProfile();
  if (!profile) return;
  const frozen = frozenFn(profile);
  const habits = await db.habits.toArray();
  for (const h of habits) {
    const logs = await db.habitLogs.where('habitId').equals(h.id).toArray();
    const next = evaluateHabit(h, logs, today, frozen);
    if (!next) continue;
    await db.habits.update(h.id, {
      state: next.state,
      stateSince: next.stateSince,
      ...(next.state === 'crescendo' && !h.reachedGrowingOn ? { reachedGrowingOn: next.stateSince } : {}),
      ...(next.state === 'automatico' && !h.reachedAutomaticOn ? { reachedAutomaticOn: next.stateSince } : {}),
    });
    const vars = { habito: h.name, completo: h.full };
    const key: Record<typeof next.transition.reason, MessageKey> = {
      aceito: 'habito_aceito',
      consistente: 'habito_consistente',
      automatizado: 'habito_automatizado',
      dias_perdidos: 'habito_recuperacao',
      recuperado: 'habito_recuperado',
    };
    await addNote(key[next.transition.reason], vars);
    if (next.state === 'automatico' && h.journeyId) await releaseNextStep(h.journeyId);
  }
}

/** Libera a próxima etapa da Jornada como hábito Proposto. */
export async function releaseNextStep(journeyId: string, force = false) {
  const journey = (await db.journeys.get(journeyId)) ?? journeyById(journeyId);
  const progress = await db.journeyProgress.get(journeyId);
  if (!progress) return null;
  const habits = await db.habits.toArray();
  if (habits.some((h) => h.journeyId === journeyId && h.state === 'proposto')) return null;
  const step = nextJourneyStep(
    journey,
    progress.currentStep,
    habits.filter((h) => h.journeyId === journeyId),
    force,
  );
  if (!step) {
    if (!journey.steps.some((s) => s.order > progress.currentStep) && !progress.completedAt) {
      await db.journeyProgress.update(journeyId, { completedAt: Date.now() });
    }
    return null;
  }
  const order = habits.filter((h) => h.routineId === step.habit.period).length;
  const habit = habitFromStep(step, journey, 'proposto', order);
  await db.habits.put(habit);
  await db.journeyProgress.update(journeyId, { currentStep: step.order });
  return habit;
}

export type AcceptResult = 'ok' | 'rotina_ocupada';

export async function acceptProposal(habitId: string, force = false): Promise<AcceptResult> {
  const h = await db.habits.get(habitId);
  if (!h) return 'ok';
  const all = await db.habits.toArray();
  if (!force && !canStartNewHabit(h.routineId, all)) return 'rotina_ocupada';
  const next = acceptHabit(h, todayKey());
  if (!next) return 'ok';
  await db.habits.update(h.id, { state: next.state, stateSince: next.stateSince, startedOn: h.startedOn ?? next.stateSince });
  await addNote('habito_aceito', { habito: h.name });
  return 'ok';
}

export async function saveHabit(h: Habit) {
  await db.habits.put(h);
}

export async function newHabit(routineId: Period, area?: Area): Promise<Habit> {
  const t = todayKey();
  const order = await db.habits.where('routineId').equals(routineId).count();
  return {
    id: uid(),
    routineId,
    name: '',
    anchor: '',
    trigger: '',
    minimal: '',
    full: '',
    durationMin: 2,
    state: 'proposto',
    stateSince: t,
    favorite: false,
    createdOn: t,
    order,
    area,
  };
}

export async function deleteHabit(id: string) {
  await db.transaction('rw', db.habits, db.habitLogs, async () => {
    await db.habits.delete(id);
    await db.habitLogs.where('habitId').equals(id).delete();
  });
}

export async function setVacation(on: boolean) {
  const p = await getProfile();
  if (!p) return;
  const t = todayKey();
  const vacations = [...p.vacations];
  const open = vacations.findIndex((v) => !v.end);
  if (on && open === -1) vacations.push({ start: t });
  if (!on && open !== -1) {
    // Termina ontem: hoje já volta a contar.
    const end = addDays(t, -1);
    if (end < vacations[open].start) vacations.splice(open, 1);
    else vacations[open] = { ...vacations[open], end };
  }
  await updateProfile({ vacations });
  if (on) await addNote('ferias');
}

// ---------- Tarefas ----------

export async function addTask(t: Partial<Task> & { title: string; category: string }) {
  const task: Task = {
    id: uid(),
    priority: 2,
    postpones: 0,
    steps: [],
    predictionSkipped: false,
    completed: 0,
    minimalDone: false,
    createdAt: Date.now(),
    ...t,
  };
  await db.tasks.put(task);
  return task;
}

export const updateTask = (id: string, patch: Partial<Task>) => db.tasks.update(id, patch);

export async function postponeTask(id: string) {
  const t = await db.tasks.get(id);
  if (t) await db.tasks.update(id, { postpones: t.postpones + 1 });
}

export async function completeTask(id: string, opts: { actualBoredom?: number; minimalDone?: boolean }) {
  await db.tasks.update(id, {
    completed: 1,
    completedAt: Date.now(),
    actualBoredom: opts.actualBoredom,
    ...(opts.minimalDone ? { minimalDone: true } : {}),
  });
}

export const reopenTask = (id: string) => db.tasks.update(id, { completed: 0, completedAt: undefined });
export const deleteTask = (id: string) => db.tasks.delete(id);

/** Junta tarefas e sessões nos números que o motor de previsão usa. */
/** Tarefa do banco com os números derivados das sessões. */
export type TaskView = Omit<Task, 'completed'> & TaskStats;

export function toTaskStats(tasks: Task[], sessions: FocusSession[]): TaskView[] {
  const byTask = new Map<string, FocusSession[]>();
  for (const s of sessions) if (s.taskId) byTask.set(s.taskId, [...(byTask.get(s.taskId) ?? []), s]);
  return tasks.map((t) => {
    const ss = byTask.get(t.id) ?? [];
    return {
      ...t,
      completed: t.completed === 1,
      actualMin: ss.reduce((a, s) => a + s.actualMin, 0),
      startedAt: ss.length ? Math.min(...ss.map((s) => s.startedAt)) : undefined,
    };
  });
}

// ---------- Sessões de foco ----------

export interface StartSession {
  taskId?: string;
  goal: string;
  level: SessionLevel;
  plannedMin: number;
  location?: string;
  ritualDone: boolean;
  environmentChecked: string[];
  environmentTotal: number;
  quickStart?: boolean;
}

export async function startSession(s: StartSession) {
  const id = uid();
  await db.focusSessions.put({
    id,
    ...s,
    startedAt: Date.now(),
    actualMin: 0,
    completed: false,
    abandoned: false,
    distractionUrges: 0,
    looseThoughts: [],
  });
  return id;
}

export const activeSession = async () =>
  (await db.focusSessions.orderBy('startedAt').reverse().limit(5).toArray()).find((s) => !s.endedAt);

export async function addLooseThought(id: string, text: string) {
  const s = await db.focusSessions.get(id);
  if (s) await db.focusSessions.update(id, { looseThoughts: [...s.looseThoughts, text] });
}

export async function addDistractionUrge(id: string) {
  const s = await db.focusSessions.get(id);
  if (s) await db.focusSessions.update(id, { distractionUrges: s.distractionUrges + 1 });
}

export async function extendSession(id: string, min: number) {
  const s = await db.focusSessions.get(id);
  if (s) await db.focusSessions.update(id, { plannedMin: s.plannedMin + min });
}

/** Encerra o timer. A avaliação vem depois, em rateSession. */
export async function endSession(id: string, outcome: 'concluida' | 'abandonada', abandonReason?: string) {
  const s = await db.focusSessions.get(id);
  if (!s || s.endedAt) return;
  const endedAt = Date.now();
  const actualMin = Math.round(((endedAt - s.startedAt) / 60_000) * 10) / 10;
  await db.focusSessions.update(id, {
    endedAt,
    actualMin,
    completed: outcome === 'concluida',
    abandoned: outcome === 'abandonada',
    abandonReason,
  });
}

/** Grava a nota e aplica a dificuldade adaptativa. Devolve a mudança, se houve. */
export async function rateSession(id: string, rating: number) {
  await db.focusSessions.update(id, { rating });
  const p = await getProfile();
  if (!p) return null;
  const sessions = (await db.focusSessions.toArray()).filter((s) => !s.quickStart && s.endedAt);
  const sug = suggestDuration(p.sessionDurationMin, sessions, Date.now(), p.lastDurationAdjustAt);
  if (sug.change) {
    await updateProfile({ sessionDurationMin: sug.durationMin, lastDurationAdjustAt: Date.now() });
    await addNote(sug.change === 'aumentou' ? 'sessao_aumentou' : 'sessao_reduziu', { minutos: sug.durationMin });
  }
  return sug;
}

// ---------- Diário ----------

export async function saveJournal(date: DateKey, patch: Partial<import('./schema').Journal>) {
  const cur = (await db.journal.get(date)) ?? { date, priorities: [] };
  await db.journal.put({ ...cur, ...patch });
}

// ---------- Backup ----------

export async function exportAll() {
  const data: Record<string, unknown[]> = {};
  for (const t of TABLES) data[t] = await db.table(t).toArray();
  return { app: 'forja', version: 1, exportedAt: new Date().toISOString(), data };
}

export async function importAll(json: { app?: string; data?: Record<string, unknown[]> }) {
  if (json.app !== 'forja' || !json.data) throw new Error('Arquivo não é um backup da Forja.');
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) {
      await db.table(t).clear();
      const rows = json.data![t];
      if (Array.isArray(rows)) await db.table(t).bulkPut(rows);
    }
  });
}

export async function resetAll() {
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) await db.table(t).clear();
  });
}

// ---------- Têmpera (temporadas de 66 dias) ----------

export const allSeasons = () => db.seasons.orderBy('number').toArray();

/** Temporada em andamento (aberta), ou undefined. */
export async function currentSeason() {
  const all = await allSeasons();
  return all.reverse().find((s) => !s.closedAt);
}

export async function startSeason(opts: { mode: 'jornada' | 'areas'; areas: Area[] }) {
  const number = (await db.seasons.count()) + 1;
  let journeyId: string | undefined;
  if (opts.mode === 'areas' && opts.areas.length > 0) {
    const journey = buildAreaJourney(`tempera-${number}`, `Têmpera ${number}`, opts.areas.map(areaById));
    journeyId = journey.id;
    await db.journeys.put(journey);
    await db.journeyProgress.put({ journeyId, currentStep: 0, startedAt: Date.now() });
    await releaseNextStep(journeyId, true);
  } else {
    journeyId = (await db.journeyProgress.toArray()).find((p) => !p.completedAt)?.journeyId;
  }
  const id = await db.seasons.add({ number, startDate: todayKey(), mode: opts.mode, areas: opts.areas, journeyId });
  return id;
}

/** Fecha a temporada e grava pontuação e rank finais. */
export async function closeSeason(id: number) {
  const s = await db.seasons.get(id);
  if (!s || s.closedAt) return;
  const input = await loadGameInput();
  const finalScore = seasonScore(input, s.startDate, todayKey());
  await db.seasons.update(id, { closedAt: Date.now(), finalScore, finalRank: rankFor(finalScore).id });
}

/** Junta os dados do banco no formato que o motor do jogo usa. */
export async function loadGameInput(): Promise<GameInput> {
  const [profile, habits, logs, sessions, tasks, journal, seasons] = await Promise.all([
    getProfile(),
    db.habits.toArray(),
    db.habitLogs.toArray(),
    db.focusSessions.toArray(),
    db.tasks.toArray(),
    db.journal.toArray(),
    db.seasons.toArray(),
  ]);
  const stats = toTaskStats(tasks, sessions);
  return {
    habits,
    logs,
    sessions,
    tasks: stats.map((t) => ({ id: t.id, category: t.category, completedAt: t.completed ? t.completedAt : undefined, isProof: isProof(t) })),
    journal,
    frozen: frozenFn(profile),
    seasons,
  };
}
