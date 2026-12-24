import Dexie, { type Table } from 'dexie';
import type { MessageBank, MessageKey } from '../engine/coach';
import type { DateKey } from '../engine/dates';
import type { Area } from '../engine/game/types';
import type { JourneyDef } from '../engine/journey';
import { JOURNEYS } from '../content';
import type { CoachTone, HabitLogStatus, HabitState, Period, SessionLevel } from '../engine/types';

export type Difficulty = 'comecar' | 'manter' | 'terminar';

export interface Vacation {
  start: DateKey;
  end?: DateKey; // inclusive; ausente = ainda ativo
}

export interface Profile {
  id: 'me';
  name: string;
  wakeTime: string; // 'HH:MM'
  sleepTime: string;
  tone: CoachTone;
  goal: string; // id da Jornada inicial
  distractingApps: string[];
  difficulty: Difficulty;
  identityPhrase: string;
  birthday?: DateKey;
  ritual: { movement: string; environment: boolean; intention: boolean };
  environmentChecklist: string[];
  locations: string[];
  categories: string[];
  vacations: Vacation[];
  sessionDurationMin: number;
  lastDurationAdjustAt: number;
  customMessages: Partial<Record<CoachTone, Partial<MessageBank>>>;
  onboardedAt: number;
}

export interface JourneyProgress {
  journeyId: string;
  currentStep: number;
  startedAt: number;
  completedAt?: number;
}

export interface Routine {
  id: string;
  name: string;
  period: Period;
  time: string; // 'HH:MM'
}

export interface Habit {
  id: string;
  routineId: string;
  name: string;
  anchor: string;
  trigger: string;
  minimal: string;
  full: string;
  durationMin: number;
  state: HabitState;
  stateSince: DateKey;
  favorite: boolean;
  createdOn: DateKey;
  order: number;
  why?: string;
  journeyId?: string;
  journeyStep?: number;
  area?: Area;
  /** Dia em que saiu de Proposto. */
  startedOn?: DateKey;
  reachedGrowingOn?: DateKey;
  reachedAutomaticOn?: DateKey;
}

export interface HabitLog {
  habitId: string;
  date: DateKey;
  status: HabitLogStatus;
}

export interface TaskStep {
  text: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  category: string;
  priority: number; // 1 alta, 2 média, 3 baixa
  postpones: number;
  stuckPromptedAtPostpones?: number;
  steps: TaskStep[];
  predictedBoredom?: number;
  predictedMin?: number;
  predictionSkipped: boolean;
  actualBoredom?: number;
  completed: 0 | 1; // número para indexar no IndexedDB
  completedAt?: number;
  minimalDone: boolean;
  createdAt: number;
  /** O que incomoda (resposta à pergunta da tarefa travada). */
  discomfort?: string;
}

export interface FocusSession {
  id: string;
  taskId?: string;
  goal: string;
  level: SessionLevel;
  startedAt: number;
  plannedMin: number;
  endedAt?: number;
  actualMin: number;
  completed: boolean;
  abandoned: boolean;
  abandonReason?: string;
  rating?: number;
  distractionUrges: number;
  looseThoughts: string[];
  location?: string;
  ritualDone: boolean;
  environmentChecked: string[];
  environmentTotal: number;
  /** Sessão "só 2 minutos", sem compromisso. */
  quickStart?: boolean;
}

export interface Journal {
  date: DateKey;
  mood?: number;
  priorities: string[]; // ids de Tarefa
  review?: string;
  gratitude?: string;
  morningAt?: number;
  eveningAt?: number;
}

export interface Season {
  id?: number;
  number: number;
  startDate: DateKey;
  /** Continua a Jornada atual ou usa um plano montado pelas áreas. */
  mode: 'jornada' | 'areas';
  areas: Area[];
  journeyId?: string;
  closedAt?: number;
  finalScore?: number | null;
  finalRank?: string;
}

export interface CoachNote {
  id?: number;
  createdAt: number;
  key: MessageKey;
  text: string;
  seen: 0 | 1;
}

export class ForjaDB extends Dexie {
  profile!: Table<Profile, string>;
  journeys!: Table<JourneyDef, string>;
  journeyProgress!: Table<JourneyProgress, string>;
  routines!: Table<Routine, string>;
  habits!: Table<Habit, string>;
  habitLogs!: Table<HabitLog, [string, string]>;
  tasks!: Table<Task, string>;
  focusSessions!: Table<FocusSession, string>;
  journal!: Table<Journal, string>;
  coachNotes!: Table<CoachNote, number>;
  seasons!: Table<Season, number>;

  constructor(name = 'forja') {
    super(name);
    this.version(1).stores({
      profile: 'id',
      journeys: 'id',
      journeyProgress: 'journeyId',
      routines: 'id, period',
      habits: 'id, routineId, state, favorite',
      habitLogs: '[habitId+date], habitId, date',
      tasks: 'id, category, completed, completedAt',
      focusSessions: 'id, taskId, startedAt',
      journal: 'date',
      coachNotes: '++id, createdAt, seen',
    });
    // v2 (Têmpera): temporadas e campos de jogo nos hábitos.
    this.version(2)
      .stores({ seasons: '++id, number, startDate' })
      .upgrade((tx) => tx.table('habits').toCollection().modify((h: Habit) => migrateHabit(h)));
  }
}

/** Preenche os campos de jogo de um hábito criado antes da Têmpera. */
export function migrateHabit(h: Habit) {
  if (!h.area) {
    const tpl = JOURNEYS.flatMap((j) => j.steps).find((st) => st.habit.name === h.name);
    if (tpl?.habit.area) h.area = tpl.habit.area;
  }
  if (h.state !== 'proposto' && !h.startedOn) h.startedOn = h.createdOn;
  if ((h.state === 'crescendo' || h.state === 'automatico') && !h.reachedGrowingOn) h.reachedGrowingOn = h.stateSince;
  if (h.state === 'automatico' && !h.reachedAutomaticOn) h.reachedAutomaticOn = h.stateSince;
}

export const db = new ForjaDB();

export const TABLES = [
  'profile',
  'journeys',
  'journeyProgress',
  'routines',
  'habits',
  'habitLogs',
  'tasks',
  'focusSessions',
  'journal',
  'coachNotes',
  'seasons',
] as const;
