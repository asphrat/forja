/**
 * Texto do coach: escolhe um modelo editável pelo tom e preenche variáveis.
 * Os modelos ficam em src/content/messages/*.json (e podem ser editados no app).
 */
import type { CoachTone } from './types';

export type MessageKey =
  | 'boas_vindas'
  | 'inicio_vazio'
  | 'habito_aceito'
  | 'habito_consistente'
  | 'habito_automatizado'
  | 'habito_recuperacao'
  | 'habito_recuperado'
  | 'proposta_recomeco'
  | 'sessao_aumentou'
  | 'sessao_reduziu'
  | 'sessao_concluida'
  | 'sessao_abandonada'
  | 'tarefa_travada'
  | 'tarefa_grande'
  | 'dia_nao_cabe'
  | 'checkin_manha'
  | 'checkin_noite'
  | 'ambiente_novo_item'
  | 'ferias';

export type MessageBank = Record<MessageKey, string[]>;
export type MessageVars = Record<string, string | number>;

/** Troca {nome} pelas variáveis; variável ausente fica como está. */
export function fill(template: string, vars: MessageVars = {}): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export function renderMessage(
  bank: MessageBank,
  key: MessageKey,
  vars: MessageVars = {},
  rng: () => number = Math.random,
): string {
  const options = bank[key];
  if (!options || options.length === 0) return '';
  const pick = options[Math.floor(rng() * options.length) % options.length];
  return fill(pick, vars);
}

/** Palavras que não cabem no tom do coach (princípio 4: nada de culpa). */
const GUILT = /\b(fracass\w*|vergonha|culpa\w*|decepcion\w*|pregui[cç]os\w*|desist(iu|ente))\b/i;

/** Verifica se um modelo foge do tom sem culpa. */
export const hasGuilt = (text: string) => GUILT.test(text);

export const TONES: { id: CoachTone; label: string; sample: string }[] = [
  { id: 'gentil', label: 'Gentil', sample: 'Acolhedor e calmo.' },
  { id: 'direto', label: 'Direto', sample: 'Curto e objetivo.' },
  { id: 'zoeira', label: 'Zoeira', sample: 'Com humor. Zoeira sim, humilhação nunca.' },
];
