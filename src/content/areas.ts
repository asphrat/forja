import type { Area } from '../engine/game/types';
import type { HabitTemplate } from '../engine/journey';

export interface AreaDef {
  id: Area;
  label: string;
  icon: string;
  description: string;
  /** Hábitos da área, do mais fácil ao mais exigente. */
  habits: (HabitTemplate & { why: string })[];
}

/** Biblioteca de áreas da vida para montar a Têmpera pelo quiz. Textos próprios da Forja. */
export const AREAS: AreaDef[] = [
  {
    id: 'sono',
    label: 'Sono',
    icon: '☾',
    description: 'Dormir no horário e acordar inteiro.',
    habits: [
      { name: 'Desacelerar à noite', anchor: '1 hora antes de dormir', trigger: 'Alarme de desacelerar', minimal: 'Baixar as luzes', full: 'Luzes baixas e telas desligadas', durationMin: 1, period: 'noite', area: 'sono',
        why: 'Avisar o corpo antes da hora de deitar facilita pegar no sono.' },
      { name: 'Deitar no horário', anchor: 'No horário-alvo de dormir', trigger: 'Alarme do horário', minimal: 'Deitar até 30 min depois', full: 'Deitar no horário certinho', durationMin: 1, period: 'noite', area: 'sono',
        why: 'Horário regular estabiliza o relógio biológico.' },
      { name: 'Luz da manhã', anchor: 'Depois de levantar', trigger: 'Abrir a janela', minimal: '1 minuto na janela', full: '10 minutos de luz do dia', durationMin: 10, period: 'manha', area: 'sono',
        why: 'Luz cedo ajuda a sentir sono na hora certa à noite.' },
    ],
  },
  {
    id: 'corpo',
    label: 'Corpo',
    icon: '⚒',
    description: 'Movimento todo dia, sem precisar de academia.',
    habits: [
      { name: 'Mover o corpo', anchor: 'Depois de levantar', trigger: 'Tapete no chão do quarto', minimal: '10 polichinelos', full: '10 minutos de exercício', durationMin: 10, period: 'manha', area: 'corpo',
        why: 'Movimento cedo melhora humor e atenção nas horas seguintes.' },
      { name: 'Caminhada curta', anchor: 'Depois do almoço', trigger: 'Tênis perto da porta', minimal: 'Volta no quarteirão', full: '20 minutos de caminhada', durationMin: 20, period: 'tarde', area: 'corpo',
        why: 'Uma caminhada depois de comer reduz a moleza da tarde.' },
      { name: 'Pausa ativa', anchor: 'Ao fim de cada sessão de foco', trigger: 'Timer acabou', minimal: 'Levantar e alongar 30 s', full: '5 minutos de alongamento', durationMin: 5, period: 'tarde', area: 'corpo',
        why: 'Blocos curtos de movimento entre sessões ajudam a manter o foco.' },
    ],
  },
  {
    id: 'mente',
    label: 'Mente',
    icon: '✎',
    description: 'Estudo, leitura e cabeça organizada.',
    habits: [
      { name: 'Leitura', anchor: 'Depois do jantar', trigger: 'Livro em cima da mesa', minimal: '1 página', full: '20 minutos', durationMin: 20, period: 'noite', area: 'mente',
        why: 'Ler um pouco todo dia soma mais que maratonas raras.' },
      { name: 'Estudar 2 minutos', anchor: 'Ao sentar na mesa', trigger: 'Material aberto', minimal: 'Ler 1 parágrafo', full: 'Uma sessão de foco de estudo', durationMin: 25, period: 'noite', area: 'mente',
        why: 'Começar é o gargalo; 2 minutos bastam para destravar.' },
      { name: 'Esvaziar a cabeça', anchor: 'Ao sentar na cama', trigger: 'Caderno na cabeceira', minimal: 'Uma linha', full: 'Pendências de amanhã e uma gratidão', durationMin: 3, period: 'noite', area: 'mente',
        why: 'Anotar pendências tira da cabeça o que ficaria rodando.' },
    ],
  },
  {
    id: 'foco',
    label: 'Foco',
    icon: '◎',
    description: 'Trabalho profundo nas coisas que importam.',
    habits: [
      { name: 'Planejar o dia', anchor: 'Com o café na mão', trigger: 'Abrir a Forja antes de outro app', minimal: 'Escolher 1 prioridade', full: 'Check-in com 3 prioridades', durationMin: 3, period: 'manha', area: 'foco',
        why: 'Decidir antes de abrir mensagens protege o dia das demandas dos outros.' },
      { name: 'Primeiro bloco de foco', anchor: 'Depois de planejar o dia', trigger: 'Prioridade 1 escolhida', minimal: 'Sessão de 2 minutos', full: 'Uma sessão de foco completa', durationMin: 25, period: 'manha', area: 'foco',
        why: 'Um bloco cedo aproveita a cabeça descansada.' },
      { name: 'Fechar o expediente', anchor: 'Ao terminar o trabalho', trigger: 'Último compromisso do dia', minimal: 'Anotar onde parei', full: 'Anotar onde parei e o próximo passo', durationMin: 2, period: 'tarde', area: 'foco',
        why: 'Fechar o dia reduz o resíduo de atenção para amanhã.' },
    ],
  },
  {
    id: 'tela',
    label: 'Tela',
    icon: '▢',
    description: 'Menos rolagem automática, mais escolha.',
    habits: [
      { name: 'Celular longe da cama', anchor: 'Depois de escovar os dentes', trigger: 'Escova guardada', minimal: 'Celular fora do alcance da mão', full: 'Celular carregando fora do quarto', durationMin: 1, period: 'noite', area: 'tela',
        why: 'Tira o último scroll da noite e o primeiro da manhã.' },
      { name: 'Manhã sem rede social', anchor: 'Ao acordar', trigger: 'Desligar o despertador', minimal: 'Primeiros 10 min sem redes', full: 'Sem redes até o primeiro bloco de foco', durationMin: 1, period: 'manha', area: 'tela',
        why: 'Começar o dia pela sua agenda, não pela dos outros.' },
      { name: 'Celular fora da mesa', anchor: 'Antes de cada sessão de foco', trigger: 'Ritual de início', minimal: 'Celular virado para baixo', full: 'Celular em outro cômodo', durationMin: 1, period: 'tarde', area: 'tela',
        why: 'O que está fora da vista puxa menos a atenção.' },
    ],
  },
  {
    id: 'cuidado',
    label: 'Cuidado',
    icon: '◇',
    description: 'Água, comida e banho: a base que segura o resto.',
    habits: [
      { name: "Copo d'água", anchor: 'Assim que levantar', trigger: 'Copo cheio ao lado da cama', minimal: 'Um gole', full: 'Um copo inteiro', durationMin: 1, period: 'manha', area: 'cuidado',
        why: 'O gatilho mais fácil de lembrar: o copo já está pronto.' },
      { name: 'Banho frio no fim', anchor: 'No fim do banho', trigger: 'Desligar o sabonete', minimal: '10 segundos de água fria', full: '1 minuto de água fria', durationMin: 1, period: 'manha', area: 'cuidado',
        why: 'Um desafio pequeno e diário treina fazer o que é desconfortável.' },
      { name: 'Comida de verdade', anchor: 'Ao montar o almoço', trigger: 'Abrir a geladeira', minimal: 'Um vegetal no prato', full: 'Metade do prato com vegetais', durationMin: 1, period: 'tarde', area: 'cuidado',
        why: 'Energia estável à tarde depende do que vai no prato.' },
    ],
  },
];

export const areaById = (id: Area) => AREAS.find((a) => a.id === id)!;
