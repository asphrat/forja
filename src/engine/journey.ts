import { BUILDING_STATES } from './habitState';
import type { Area } from './game/types';
import type { HabitState, Period } from './types';

export interface HabitTemplate {
  name: string;
  anchor: string;
  trigger: string;
  minimal: string;
  full: string;
  durationMin: number;
  period: Period;
  area?: Area;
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

/**
 * Monta o plano de uma Têmpera a partir das áreas escolhidas: o primeiro hábito
 * de cada área, na ordem escolhida, depois o segundo de cada uma, e assim por
 * diante, até `maxSteps`. As etapas são liberadas uma de cada vez.
 */
export function buildAreaJourney(
  id: string,
  title: string,
  areas: { habits: (HabitTemplate & { why: string })[] }[],
  maxSteps = 6,
): JourneyDef {
  const steps: JourneyStep[] = [];
  for (let round = 0; steps.length < maxSteps; round++) {
    let added = false;
    for (const a of areas) {
      const h = a.habits[round];
      if (!h || steps.length >= maxSteps) continue;
      const { why, ...habit } = h;
      steps.push({ order: steps.length + 1, habit, why });
      added = true;
    }
    if (!added) break;
  }
  return { id, title, description: 'Plano montado pelas áreas que você escolheu.', goal: 'tempera', steps };
}
