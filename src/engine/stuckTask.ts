import { config as defaultConfig, type Config } from './config';

/** Regra 4: tarefa adiada 2 vezes dispara a pergunta "o que nela incomoda?". */
export function isStuck(
  task: { postpones: number; completed: boolean; stuckPromptedAtPostpones?: number },
  cfg: Config = defaultConfig,
): boolean {
  if (task.completed) return false;
  if (task.postpones < cfg.stuckTask.postponesToTrigger) return false;
  // Pergunta de novo só se foi adiada mais uma rodada depois da última pergunta.
  const last = task.stuckPromptedAtPostpones;
  return last === undefined || task.postpones - last >= cfg.stuckTask.postponesToTrigger;
}
