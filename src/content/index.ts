import type { MessageBank } from '../engine/coach';
import type { JourneyDef } from '../engine/journey';
import type { CoachTone } from '../engine/types';
import manha from './journeys/manha-de-aco.json';
import foco from './journeys/foco-para-estudar.json';
import sono from './journeys/dormir-melhor.json';
import gentil from './messages/gentil.json';
import direto from './messages/direto.json';
import zoeira from './messages/zoeira.json';

export const JOURNEYS = [manha, foco, sono] as JourneyDef[];

export const MESSAGES: Record<CoachTone, MessageBank> = {
  gentil: gentil as MessageBank,
  direto: direto as MessageBank,
  zoeira: zoeira as MessageBank,
};

/** Itens que o checklist de ambiente pode ganhar, um de cada vez. */
export const ENVIRONMENT_POOL = [
  'Celular em outro cômodo',
  'Água na mesa',
  'Mesa limpa',
  'Notificações do computador desligadas',
  'Abas que não são da tarefa fechadas',
  'Fone com som de foco',
  'Material da tarefa aberto',
];

export const DEFAULT_CATEGORIES = ['Trabalho', 'Estudo', 'Casa', 'Pessoal'];
