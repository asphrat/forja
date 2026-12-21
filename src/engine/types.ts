import type { DateKey } from './dates';

export type HabitState = 'proposto' | 'minimo' | 'crescendo' | 'automatico' | 'recuperacao';
export type HabitLogStatus = 'feito' | 'minimo' | 'pulado' | 'congelado';
export type Period = 'manha' | 'tarde' | 'noite';
export type SessionLevel = 'leve' | 'firme' | 'total';
export type CoachTone = 'gentil' | 'direto' | 'zoeira';

export interface HabitCore {
  state: HabitState;
  /** Dia em que entrou no estado atual. */
  stateSince: DateKey;
}

export interface HabitLogCore {
  date: DateKey;
  status: HabitLogStatus;
}

export interface SessionCore {
  startedAt: number; // epoch ms
  plannedMin: number;
  /** Minutos efetivos de timer. */
  actualMin: number;
  completed: boolean;
  abandoned: boolean;
  rating?: number; // 1 a 5
  location?: string;
  ritualDone?: boolean;
  /** Itens do checklist de ambiente marcados nesta sessão. */
  environmentChecked?: string[];
  /** Tamanho do checklist no momento da sessão. */
  environmentTotal?: number;
}

export interface TaskCore {
  id: string;
  category: string;
  predictedBoredom?: number;
  predictedMin?: number;
  predictionSkipped: boolean;
  actualBoredom?: number;
  completed: boolean;
  completedAt?: number;
  minimalDone: boolean;
  postpones: number;
}

/** Tarefa com os números derivados das sessões. */
export interface TaskStats extends TaskCore {
  /** Soma dos minutos de todas as sessões da tarefa. */
  actualMin: number;
  /** Início da primeira sessão (epoch ms), se houver. */
  startedAt?: number;
}

/** Diz se um dia está congelado (modo férias). */
export type FrozenFn = (date: DateKey) => boolean;
export const noFrozen: FrozenFn = () => false;
