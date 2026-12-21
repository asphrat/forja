import { BUILDING_STATES } from './habitState';
import type { HabitState, Period } from './types';

export interface HabitTemplate {
  name: string;
  anchor: string;
  trigger: string;
  minimal: string;
  full: string;
  durationMin: number;
  period: Period;
}

export interface JourneyStep {
  order: number;
  habit: HabitTemplate;
  /** Texto curto explicando o porquê. */
  why: string;
}

export interface JourneyDef {
  id: string;
  title: string;
  description: string;
  goal: string;
  steps: JourneyStep[];
}

export interface HabitInRoutine {
  id: string;
  routineId: string;
  state: HabitState;
  journeyStep?: number;
}

/** Regra 1: só um hábito em construção por rotina. */
export function canStartNewHabit(routineId: string, habits: HabitInRoutine[]): boolean {
  return !habits.some((h) => h.routineId === routineId && BUILDING_STATES.includes(h.state));
}

/**
 * Próxima etapa da Jornada a liberar, ou null.
 * Libera quando todas as etapas já liberadas estão Automáticas, ou se o
 * usuário pedir (`force`). Nunca libera duas vezes a mesma etapa.
 */
export function nextJourneyStep(
  journey: JourneyDef,
  currentStep: number,
  habits: HabitInRoutine[],
  force = false,
): JourneyStep | null {
  const next = journey.steps.find((s) => s.order === currentStep + 1);
  if (!next) return null;
  if (force) return next;
  const released = habits.filter((h) => h.journeyStep !== undefined && h.journeyStep <= currentStep);
  const allAutomatic = released.every((h) => h.state === 'automatico');
  return allAutomatic ? next : null;
}
