import type { DateKey } from '../dates';
import type { FrozenFn, HabitLogStatus, HabitState } from '../types';

/** Áreas da vida usadas no quiz da temporada e para alimentar os atributos. */
export type Area = 'sono' | 'corpo' | 'mente' | 'foco' | 'tela' | 'cuidado';
export type Attribute = 'foco' | 'constancia' | 'corpo' | 'mente';

export const AREA_ATTRIBUTE: Record<Area, Attribute> = {
  sono: 'corpo',
  corpo: 'corpo',
  cuidado: 'corpo',
  mente: 'mente',
  foco: 'foco',
  tela: 'foco',
};

export interface GameHabit {
  id: string;
  state: HabitState;
  area?: Area;
  /** Dia em que o hábito começou de fato (saiu de Proposto). */
  startedOn?: DateKey;
  reachedGrowingOn?: DateKey;
  reachedAutomaticOn?: DateKey;
}

export interface GameInput {
  habits: GameHabit[];
  logs: { habitId: string; date: DateKey; status: HabitLogStatus }[];
  sessions: { startedAt: number; actualMin: number; completed: boolean; abandoned: boolean; quickStart?: boolean; endedAt?: number }[];
  tasks: { id: string; category: string; completedAt?: number; isProof: boolean }[];
  journal: { date: DateKey; priorities: string[]; morningAt?: number; eveningAt?: number; review?: string }[];
  frozen: FrozenFn;
  /** Temporadas, para os bônus de marco. */
  seasons: { startDate: DateKey }[];
}

export type XpSource =
  | 'habito'
  | 'habito_minimo'
  | 'tarefa'
  | 'prioridade'
  | 'sessao'
  | 'checkin'
  | 'diario'
  | 'crescendo'
  | 'automatico'
  | 'marco';

export interface XpEvent {
  date: DateKey;
  source: XpSource;
  amount: number;
  /** Pontos de atributo que o evento rende (além do XP). */
  attributes: Partial<Record<Attribute, number>>;
}
