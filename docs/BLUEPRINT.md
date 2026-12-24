# Blueprint: coach de foco e hábitos (Fabulous + Opal + neurociência)

20/12/2026

## Visão geral e princípios

O app é um coach pessoal que junta três camadas: **rotinas e hábitos** (o lado Fabulous), **proteção da atenção** (o lado Opal) e **um motor de coaching baseado em ciência comportamental** que decide o que pedir, quando e com que dificuldade. Uso pessoal, um único usuário, sem publicação.

Nome provisório: **Forja** (troque à vontade).

**Princípios de produto (regras que o código deve respeitar):**

1. **Começar ridiculamente pequeno.** Todo hábito novo entra na versão mínima (2 minutos) e só cresce quando há consistência.
2. **Um hábito novo de cada vez.** O motor só libera o próximo depois que o atual estabiliza.
3. **Fricção onde está a distração, zero fricção onde está a tarefa.** Abrir a tarefa leva um toque; abrir a rede social exige intenção explícita.
4. **Recaída é dado, não fracasso.** Nada de mensagens de culpa; perder um dia aciona o modo recuperação, não zera tudo.
5. **Privacidade total.** Tudo local no aparelho ou no seu servidor caseiro; nenhum dado sai para terceiros.
6. **Medir para ajustar.** Cada intervenção registra resultado, e o motor usa isso para adaptar dificuldade e horários.

**O que fica de fora de propósito:** comunidade, ranking com outras pessoas, monetização, paywall e qualquer conteúdo copiado dos apps de referência. As ideias e mecânicas são inspiração; textos, ilustrações e áudios são seus.

## Engenharia reversa do Fabulous

O Fabulous vende uma transformação em etapas, não uma lista de tarefas: o usuário escolhe uma meta, recebe uma Journey e ganha um hábito novo por vez dentro de rotinas com horário. ([App Store](https://apps.apple.com/US/app/id1203637303), [análise da Autonomous](https://www.autonomous.ai/en-MY/ourblog/is-the-fabulous-app-worth-it-full-review-inside))

| Mecânica observada | Lógica de negócio inferida | Estratégia comportamental | Levar para o app? |
| --- | --- | --- | --- |
| Onboarding com escolha de meta (sono, manhã, foco) | Segmenta o usuário e escolhe a Journey inicial | Compromisso declarado + personalização percebida | Sim, como questionário de 5 perguntas |
| Journeys com marcos e cartas de “desbloqueio” | Máquina de estados: só avança quando o hábito atual atinge X dias | Progressão gradual, sensação de jornada (narrativa) | Sim, núcleo do motor |
| Rotinas manhã/tarde/noite com hábitos encadeados | Rotina = lista ordenada de hábitos com duração; player passa tela a tela | Empilhamento de hábitos (âncora → novo hábito) | Sim |
| Coaching em áudio curto (1–3 min) e cartas | Conteúdo ligado à etapa da Journey | Reforçar o “porquê”, reforço de identidade | Sim, gerado por IA ou escrito por você |
| Lembretes com frases motivacionais | Notificação agendada por rotina, texto rotativo | Gatilho externo no momento certo | Sim, com adaptação de horário |
| Desafios (ex.: sono) | Programa curto com início e fim | Meta de prazo curto, efeito novidade | Sim, como “sprints” de 7 a 21 dias |
| Diário, humor e gratidão | Registros com data, consultáveis | Autorreflexão, rotular emoções | Sim, versão enxuta |
| Premium com hábitos ilimitados e coaching 1:1 | Limitação artificial da versão grátis para converter | Monetização (paywall) | Não; tudo liberado |

**Fraquezas observadas (oportunidades):** usuários reclamam da navegação confusa, da falta de favoritos e da falta de um modo pausa para viagens. ([App Store](https://apps.apple.com/au/app/id1203637303?l=en-au), [App Store PH](https://apps.apple.com/ph/app/id1203637303?l=en-gb)) No seu app: favoritos, **modo férias/plantão** que congela sequências e uma tela inicial com uma única ação principal.

## Engenharia reversa do Opal

O Opal vende controle da atenção: bloqueia apps por regra, mede o tempo focado e transforma isso em pontuação e recompensa. Todo o bloqueio usa a API de Screen Time da Apple e roda no aparelho, sem mandar dados para fora. ([App Store](https://apps.apple.com/app/1497465230), [App Store PH](https://apps.apple.com/PH/app/id1497465230))

| Mecânica observada | Lógica de negócio inferida | Estratégia comportamental | Levar para o app? |
| --- | --- | --- | --- |
| Sessões de foco agendadas por dia e hora | Regra = {apps bloqueados, janela de tempo, dias, dificuldade} | Intenção de implementação (“quando X, então Y”) automatizada | Sim |
| Níveis de dificuldade; Deep Focus não deixa cancelar | Desbloqueio com custo variável: fácil, espera, impossível | Pré-compromisso (amarrar-se ao mastro, como Ulisses) | Sim, com 3 níveis |
| Limite de tempo e de aberturas por app | Contador diário; ao estourar, bloqueia | Teto de consumo, quebra do uso automático | Sim |
| Pausas: escolher o app, escrever a intenção, definir um timer | Desbloqueio temporário condicionado a um texto + duração | Pausa consciente: transforma impulso em decisão | Sim, peça central |
| Integração com Modos de Foco e Atalhos do iPhone | Sessão liga/desliga por evento (abrir app, horário, local) | Gatilho por contexto | Sim (é o caminho sem Mac; ver Arquitetura) |
| Focus Score e relatórios | Métrica diária: tempo focado ÷ tempo distraído | Feedback imediato, autoconhecimento | Sim |
| Sequências, gemas e ranking | Moeda virtual e comparação social | Gamificação e prova social | Gemas sim; ranking não |
| Lembretes ao se distrair ou bater o limite | Notificação disparada por evento de uso | Interromper o piloto automático | Sim |

**Fraquezas observadas:** nas avaliações aparecem bloqueios que falham depois de várias pausas e mensagens moralizantes que não dá para configurar. ([App Store SG](https://apps.apple.com/sg/app/id1497465230), [App Store IL](https://apps.apple.com/il/app/id1497465230)) No seu app: confiabilidade do bloqueio acima de visual, e todo texto de intervenção editável.

## Camada de neurociência e ciência comportamental

Cada mecanismo abaixo vira uma regra ou feature concreta. A coluna de evidência separa o que é bem estabelecido do que é popular mas fraco, para o app não virar “neuro-marketing”. Os estudos são citados de memória; confira antes de usar como referência formal.

**Procrastinação**

| Mecanismo | O que diz | Vira no app | Evidência |
| --- | --- | --- | --- |
| Procrastinação como regulação emocional (Sirois e Pychyl) | Adiamos para fugir do desconforto da tarefa, não por preguiça | Antes de começar: “o que nessa tarefa incomoda?” + sugestão de versão menor | Forte |
| Teoria da Motivação Temporal (Steel) | Motivação = expectativa × valor ÷ (impulsividade × atraso) | Quebrar tarefa em passos curtos (reduz atraso) e bloquear distrações (reduz impulsividade) | Moderada |
| Intenções de implementação (Gollwitzer) | Planos “quando X, faço Y” aumentam muito a execução | Todo hábito e tarefa nasce com gatilho, hora e lugar | Forte |
| Regra dos 2 minutos e efeito Zeigarnik | Começar é o gargalo; tarefa aberta “puxa” a mente de volta | Botão “só 2 minutos” que inicia timer sem compromisso | Moderada |
| Autocompaixão (Wohl et al.) | Perdoar-se por procrastinar reduz a procrastinação seguinte | Tom do coach sem culpa; modo recuperação após falha | Moderada |
| Temptation bundling (Milkman) | Juntar algo prazeroso a uma tarefa chata | Playlist ou podcast “só libera” durante a tarefa | Moderada |
| Efeito recomeço (Dai e Milkman) | Marcos temporais (segunda, dia 1, aniversário) aumentam disposição | Coach propõe novos hábitos nessas datas | Moderada |

**Neuroplasticidade e formação de hábito**

| Mecanismo | O que diz | Vira no app | Evidência |
| --- | --- | --- | --- |
| Automatização por repetição em contexto estável (Lally et al.; gânglios da base) | Hábito leva em média \~66 dias, com grande variação; falhar um dia não atrapalha | Medir “força do hábito” por consistência em janela móvel, não sequência perfeita | Forte |
| Empilhamento de hábitos | Um hábito já automático serve de gatilho para o novo | Campo “âncora” obrigatório no hábito | Moderada |
| Prática espaçada e recuperação ativa | Revisar em intervalos crescentes e testar-se fixa memória | Módulo de estudo com flashcards (útil para SC-200/Security+) | Forte |
| Sono e consolidação | Memória e controle de impulsos pioram com sono ruim | Rotina noturna com bloqueio de telas e horário-alvo de dormir | Forte |
| Exercício aeróbico | Melhora humor, atenção e plasticidade (BDNF) | Pequenos blocos de movimento entre sessões de foco | Moderada |
| “Detox de dopamina” | Ideia popular de “zerar” dopamina; mecanismo não é esse | Usar só como redução de estímulo, sem promessas neurológicas | Fraca |

**Foco profundo e hiperfoco**

| Mecanismo | O que diz | Vira no app | Evidência |
| --- | --- | --- | --- |
| Condições de flow (Csikszentmihalyi) | Meta clara, feedback imediato e desafio equilibrado com a habilidade | Sessão começa com objetivo escrito; dificuldade da meta se ajusta | Moderada |
| Resíduo de atenção (Leroy) | Trocar de tarefa deixa parte da atenção presa na anterior | Uma tarefa por sessão; anotação rápida de “pensamentos soltos” para esvaziar a mente | Moderada |
| Fricção e custo de acesso | Pequenos obstáculos reduzem muito o uso impulsivo | Pausa consciente com espera de 10 s e intenção escrita | Forte |
| Blocos de tempo (Pomodoro, ciclos de \~90 min) | Popular; ritmo ultradiano tem base fraca | Duração configurável, motor aprende seu bloco ideal pelos dados | Fraca |
| Ruído de fundo e música sem letra | Efeito varia muito entre pessoas | Sons de foco opcionais | Fraca |

**Nota sobre hiperfoco:** se a busca por hiperfoco vier junto com suspeita de TDAH, o app ajuda na rotina, mas não substitui avaliação profissional.

## Módulos e funcionalidades

São oito módulos; os marcados MVP entram na primeira versão.

1. **Onboarding e perfil (MVP).** Questionário de 5 perguntas: meta principal, horário de acordar e dormir, apps que mais distraem, maior dificuldade (começar, manter, terminar) e tom do coach (direto ou acolhedor). Gera a primeira Jornada e as regras de bloqueio iniciais.
2. **Jornadas (MVP).** Programas em etapas (ex.: “Manhã de aço”, “Foco para estudar”, “Dormir melhor”). Cada etapa libera um hábito ou desafio, com um texto curto explicando o porquê.
3. **Rotinas e hábitos (MVP).** Rotinas manhã, tarde e noite; cada hábito tem âncora, gatilho, versão mínima, versão completa e duração. Player tela a tela com timer. Modo férias que congela tudo sem perder progresso.
4. **Sessões de foco (MVP).** Escolher tarefa, escrever o objetivo da sessão, definir duração e nível (leve, firme, bloqueio total). Durante a sessão: timer, caixa de “pensamentos soltos” e bloqueio dos apps da lista. No fim: avaliação rápida (“quanto rendeu?” de 1 a 5).
5. **Escudo de atenção (MVP parcial).** Regras agendadas, limite diário por app, limite de aberturas e pausa consciente (esperar 10 s, escrever a intenção, escolher 5, 10 ou 15 min). Veja na seção Arquitetura o que dá para fazer em cada plataforma.
6. **Coach (MVP básico, IA depois).** Check-in de manhã (plano do dia, 3 prioridades) e de noite (revisão, humor, uma linha de diário). Antes de tarefa travada, pergunta o que incomoda e sugere a versão de 2 minutos. Fase 2: coach com LLM que lê seus dados e conversa.
7. **Painel e métricas (MVP).** Focus Score diário, horas de foco por semana, força de cada hábito (consistência nos últimos 21 dias), pausas usadas e horários em que você mais se distrai.
8. **Estudo (fase 2).** Flashcards com repetição espaçada e sessões de foco ligadas ao baralho, para as certificações.

**Gamificação sem ranking:** XP por sessão concluída, níveis por Jornada e gemas que liberam temas e sons. Nunca XP por tempo de tela evitado sozinho, para não premiar só abstinência.

## Motor do coach: regras, estados e adaptação

O motor é um conjunto de regras determinísticas (sem IA no MVP) que roda a cada evento: check-in, fim de sessão, hábito marcado ou perdido, abertura de app bloqueado. A IA entra na Fase 3 só para conversar e redigir mensagens, nunca para decidir regras de bloqueio.

Ciclo de vida de um hábito (máquina de estados):

```
Proposto --aceito no check-in--> Mínimo (2 min)
Mínimo --≥80% de consistência em 14 dias--> Crescendo
Crescendo --≥85% de consistência em 21 dias--> Automático (libera o próximo hábito da Jornada)
Mínimo | Crescendo --2 dias perdidos--> Recuperação
Recuperação --3 dias seguidos feitos--> Mínimo
```

Cada hábito percorre esses estados; os limites de 80%, 85%, 14 e 21 dias são valores iniciais para ajustar com o uso.

**Regras principais**

1. **Um hábito em construção por rotina.** Só um hábito por rotina pode estar em Mínimo ou Crescendo; o próximo da Jornada é liberado quando o atual chega a Automático, ou se você pedir.
2. **Dificuldade adaptativa das sessões.** Mira uma taxa de sucesso de cerca de 80%. Cinco sessões seguidas concluídas e bem avaliadas: +5 min. Taxa abaixo de 60% na semana: −5 min e sugestão do nível leve.
3. **Melhores horários.** O motor cruza a nota de cada sessão (1 a 5) com a hora do dia e passa a sugerir as sessões nas suas faixas mais produtivas.
4. **Tarefa travada.** Tarefa adiada 2 vezes dispara a pergunta “o que nela incomoda?” e oferece quebrar em passos ou fazer só 2 minutos.
5. **Distração durante sessão.** Tentou abrir app bloqueado: no nível leve, aparece a pausa consciente; no firme, espera de 30 s mais intenção escrita; no bloqueio total, só a mensagem de volta.
6. **Lembretes que se ajustam.** Lembrete ignorado 3 dias seguidos muda de horário em 30 min ou pergunta se o gatilho ainda faz sentido.
7. **Datas de recomeço.** Segunda-feira, dia 1 e seu aniversário são os dias preferidos para propor um hábito novo.
8. **Tom.** Mensagens vêm de modelos editáveis, no tom escolhido no onboarding; nenhuma mensagem de culpa.

**Focus Score do dia:** minutos focados ÷ (minutos focados + minutos em apps de distração dentro das janelas de foco) × 100. Onde a plataforma não mede o uso de outros apps, conta só as sessões concluídas versus abandonadas.

## Notificações insistentes (estilo Duolingo)

As notificações funcionam como uma escada: quanto mais perto do hábito se perder, mais insistentes ficam, com humor e personagem no lugar de culpa. Chato pode, culpa não. Se você ignorar por dias, o app recua, para o lembrete não virar ruído.

**O que o Duolingo faz (engenharia reversa):**

- **Horário aprendido:** lembra no horário em que você costuma praticar, não num horário fixo.
- **Sequência em risco:** à noite, avisa que a ofensiva vai se perder, explorando a aversão à perda.
- **Mascote com personalidade:** a coruja é engraçada e passivo-agressiva; a mensagem é lembrada e vira meme.
- **Rotação inteligente de mensagens:** a Duolingo publicou um algoritmo do tipo “bandit” que escolhe o texto com melhor resposta e evita repetir os recentes (artigo no KDD 2020, citado de memória).
- **Desistência estratégica:** depois de dias ignorado, manda algo como “parece que esses lembretes não estão ajudando, vamos parar”. Esse aviso, por si só, costuma trazer a pessoa de volta.

**Escada de insistência por hábito**

| Nível | Quando dispara | Exemplo de mensagem |
| --- | --- | --- |
| 0. Lembrete | No horário da âncora | “Hora da leitura. Só 2 minutos?” |
| 1. Cutucada | 2 h sem marcar | “Seu livro tá aí parado te olhando.” |
| 2. Sequência em risco | 21h | “Faltam 3 horas pra salvar 12 dias de leitura.” |
| 3. Última chamada | 1 h antes de dormir | “Última chance. Versão mínima: 1 página e pronto.” |
| Durante sessão de foco | Abriu app de distração (via Atalhos) | “Você tá no meio de uma sessão. Volta pra tarefa?” |

**Regras do motor de notificações**

1. **Teto diário:** no máximo 4 por hábito e 8 no total por dia; nenhuma entre a hora de dormir e a de acordar.
2. **Um toque resolve:** tocar na notificação abre direto a tela do hábito com os botões “fiz”, “versão mínima” e “adiar 30 min”.
3. **Rotação de mensagens:** banco de uns 30 textos por nível. O motor escolhe por epsilon-greedy (80% das vezes o texto com melhor taxa de resposta, 20% um aleatório) e nunca repete os últimos 5.
4. **Medição:** cada envio registra se foi aberto e se o hábito foi feito em até 1 h. Isso alimenta a rotação e o horário aprendido.
5. **Antifadiga:** 5 dias seguidos ignorando os níveis 2 e 3 fazem o app voltar só ao nível 0 e mandar “vou dar um tempo nas cutucadas”. A escada volta quando você marcar algo.
6. **Personagem e tom:** mascote próprio (ex.: um ferreiro, combinando com o nome Forja) com três tons escolhidos no onboarding: gentil, direto ou zoeira (modo Duolingo). Zoeira sim; humilhação, nunca.

**Limite técnico no iPhone:** um PWA não agenda notificações locais de forma confiável; o Web Push precisa de um servidor que envie a notificação (chaves VAPID), e o PWA tem que estar na Tela de Início (iOS 16.4 ou mais novo). Com isso, o servidor caseiro ou a sua nuvem Oracle deixa de ser opcional a partir da Fase 2. Alternativa sem servidor: automações de horário fixo nos Atalhos do iOS com “Mostrar notificação”, mas aí não tem horário aprendido nem escada adaptativa.

**No modelo de dados:** acrescente a entidade Notificação (hábito\_id, nível, texto\_id, enviada\_em, aberta, hábito\_feito\_em\_1h).

## Upgrade: previsão e realidade (cérebro preditivo)

Três ideias entram já na Fase 1: previsão vs. realidade, fator de correção de tempo e provas de identidade. Elas custam poucos campos, reaproveitam dados que o app já coleta e atacam diretamente a tendência de achar a tarefa pior e mais curta do que ela é. A base vem do processamento preditivo (episódio do Eslen Podcast com o Dr. Paulo Teston) e de dois efeitos bem documentados: a falácia do planejamento e os erros de previsão afetiva.

| Ideia | Prioridade | Onde entra | Motivo |
| --- | --- | --- | --- |
| 1. Previsão vs. realidade | Alta | Fase 1 | 2 campos antes e 1 depois da tarefa; corrige a superestimativa de chatice, que alimenta a procrastinação |
| 2. Fator de correção de tempo | Alta | Fase 1 | Sai quase de graça depois da ideia 1 e combate a falácia do planejamento |
| 3. Provas de identidade | Média-alta | Fase 1 | Contador sobre dados que já existem |
| 6. Rituais 4E | Média | Fase 1 | Novo: ritual de início e local da sessão. Captura rápida e planos se-então já estão no blueprint |
| 7. Ambiente aos poucos | Média | Fase 1, dentro do ritual | Vira um checklist de ambiente antes do timer |
| 5. Bloqueio de distrações | Já planejado | Fase 2 | Nada muda |
| 4. Recompensas variáveis | Baixa | Fase 3 | É o mesmo mecanismo que prende em redes sociais e caça-níqueis; usar pouco e só depois de ter dados |

### Especificação 1: previsão vs. realidade

- **Antes de iniciar a tarefa** (tela de previsão, no máximo 10 segundos): chatice prevista de 1 a 10 (slider) e tempo previsto em minutos. Dá para pular, mas o app registra que pulou.
- **Feedback na hora de prever:** se houver 3 ou mais tarefas da mesma categoria, mostrar “Tarefas de Estudo que você previu como 8 terminaram em 5, em média”. É a atualização da crença acontecendo na prática.
- **Depois de concluir:** chatice real de 1 a 10. O tempo real vem do timer, somando todas as sessões da tarefa.
- **Erro de chatice** = prevista − real (positivo = você superestimou).
- **Tela de histórico:** gráfico de pontos das últimas 30 tarefas (prevista no eixo x, real no y) com a linha diagonal de previsão perfeita, mais uma frase-resumo: “Você prevê, em média, 2,3 pontos de chatice a mais do que sente”.

### Especificação 2: fator de correção de tempo

- Para cada tarefa concluída: razão = tempo real ÷ tempo previsto.
- O fator usa média geométrica com uma “crença inicial” de 1,0 que pesa como 5 tarefas: com poucos dados, ele fica perto de 1; com muitos, passa a seguir o histórico. É uma atualização bayesiana simples:

```latex
\text{fator} = \exp\left( \frac{\sum_{i=1}^{n} \ln(\text{real}_i / \text{previsto}_i)}{n + 5} \right)
```

- O fator é calculado por categoria quando ela tem 8 ou mais tarefas; abaixo disso, usa o fator global.
- **Ao estimar:** “Você estimou 40 min. Pelo seu histórico (1,6×), conte com uns 64 min”, com botão para aceitar o tempo corrigido.
- **Check-in da manhã:** soma os tempos corrigidos das 3 prioridades e avisa se não cabem no dia.

### Especificação 3: provas de identidade

- Frase de identidade definida no onboarding e editável (padrão: “Sou alguém que termina o que começa”).
- Cada tarefa concluída vira uma prova, desde que tenha pelo menos 2 minutos de sessão ou uma versão mínima feita. Assim marcar tarefa vazia não conta.
- Na tela inicial, um contador grande: “147 provas de que você termina o que começa”.
- Ao lado, a taxa de conclusão dos últimos 30 dias (concluídas ÷ iniciadas), para a evidência ser honesta.
- O coach sugere dividir uma tarefa grande quando ela passa de 90 min no tempo corrigido: tarefas menores geram mais provas e mais dados para o fator.

### Especificação 4: ritual de início e ambiente (4E)

- Ritual configurável de até 3 passos antes do timer: **movimento** (ex.: 10 flexões), **ambiente** (checklist: celular em outro cômodo, água, mesa limpa) e **intenção** (o objetivo da sessão, que já existe).
- Campo **local** em cada sessão, escolhido numa lista curta que você mesmo cria (ex.: escritório, mesa da sala).
- O painel cruza a nota das sessões com local, horário e ritual feito ou não: “Com o ritual, suas sessões rendem 0,8 ponto a mais”. O coach passa a sugerir o local e o horário com melhor nota.
- O checklist de ambiente cresce aos poucos: o app sugere um item novo só quando os atuais são cumpridos em 80% das sessões da semana.

### Especificação 5: recompensas variáveis (Fase 3)

- Ao concluir uma sessão, há 1 chance em 5 de surpresa: gemas bônus, um tema novo ou uma mensagem especial do mascote.
- A surpresa só vem por concluir algo, nunca por abrir o app, e nunca envolve dinheiro.

### Mudanças no modelo de dados

| Entidade | Campos novos |
| --- | --- |
| Tarefa | categoria, chatice\_prevista, tempo\_previsto\_min, previsão\_pulada, chatice\_real, tempo\_real\_min, concluída\_em |
| SessãoFoco | local, ritual\_feito |
| Perfil | frase\_identidade, passos\_do\_ritual\[\], checklist\_ambiente\[\], locais\[\] |

Provas, erro médio de chatice e fator de correção são calculados a partir desses campos; não precisam de tabela própria.

### Critérios de aceite

- Prever uma tarefa leva no máximo 2 toques e 1 número digitado.
- Com 0 tarefas concluídas, o fator vale exatamente 1,0; testes unitários cobrem 0, 1, 5 e 50 registros e valores extremos.
- O fator por categoria só aparece com 8 ou mais tarefas.
- Tarefas sem sessão e sem versão mínima não contam como prova.
- Todos os cálculos ficam em `src/engine/prediction.ts`, sem dependência de interface.

## Modelo de dados

Onze entidades cobrem o MVP. Guarde tudo localmente (SQLite ou IndexedDB) com exportação em JSON para backup no seu servidor caseiro.

| Entidade | Campos principais | Observação |
| --- | --- | --- |
| Perfil | nome, hora de acordar, hora de dormir, tom do coach, meta principal, apps que distraem | Um registro só |
| Jornada | id, título, descrição, etapas\[\] (ordem, hábito ou desafio, texto do porquê) | Modelos editáveis em JSON |
| ProgressoJornada | jornada\_id, etapa\_atual, iniciada\_em, concluída\_em |  |
| Rotina | id, nome, período (manhã, tarde, noite), horário, hábitos\[\] em ordem |  |
| Hábito | id, nome, âncora, gatilho, versão mínima, versão completa, duração, estado, favorito | Estado segue o diagrama do motor |
| RegistroHábito | hábito\_id, data, status (feito, mínimo, pulado, congelado) | Base da força do hábito |
| Tarefa | id, título, prioridade, adiamentos, passos\[\] | Contador de adiamentos alimenta a regra de tarefa travada |
| SessãoFoco | id, tarefa\_id, objetivo, nível, início, fim planejado, fim real, concluída, nota 1 a 5, tentativas de distração, pensamentos soltos\[\] | Base do Focus Score e dos melhores horários |
| RegraBloqueio | id, apps ou sites, dias, janela de horário, limite diário, limite de aberturas, nível |  |
| EventoPausa | regra\_id, app, intenção escrita, duração, data e hora | Mostra para que você realmente usa as pausas |
| Diário | data, humor 1 a 5, prioridades\[\], revisão, gratidão | Check-ins de manhã e noite |

Na fase 2 entram Baralho e Cartão (repetição espaçada, com próxima revisão e facilidade) e Gemas (saldo e itens liberados).

## Arquitetura e restrições de plataforma

O bloqueio de apps é a parte mais difícil: no iPhone, só um app nativo com a API de Screen Time bloqueia de verdade, e isso exige um Mac com Xcode. Sem Mac, dá para chegar perto com um PWA mais os Atalhos do iOS.

| Caminho | Bloqueia de verdade? | O que precisa | Custo e esforço |
| --- | --- | --- | --- |
| PWA (React + Vite) + Atalhos do iOS | Não; cria fricção: abrir o app de distração abre a sua tela de pausa consciente | Qualquer PC; automação pessoal “Ao abrir app” configurada à mão no iPhone | Grátis, baixo esforço; você já fez um PWA com o Tabata |
| App nativo iOS (SwiftUI + FamilyControls, ManagedSettings, DeviceActivity) | Sim, igual ao Opal | Mac com Xcode; provavelmente conta Apple Developer paga (US$ 99/ano) para não reassinar toda semana — confirme na documentação da Apple | Alto; Swift e APIs restritas |
| App Android (Kotlin, UsageStats + serviço de acessibilidade) | Sim, no tablet | Android Studio em Windows ou Linux | Grátis, esforço médio; só vale se o tablet for usado para estudar |
| Extensão de navegador (Manifest V3) | Sim, sites no PC | Chrome ou Firefox | Grátis, baixo esforço |

**Recomendação:** comece com PWA + Atalhos + extensão de navegador. Deixe o app nativo iOS para quando tiver acesso a um Mac.

Arquitetura recomendada:

```
Atalhos do iOS (abrir app de distração) --abre--> PWA Forja (rotinas, sessões, coach; dados locais em IndexedDB)
PWA Forja <--sincroniza--> Servidor caseiro (API, backup e envio de Web Push; Docker no homelab)
Extensão do navegador (bloqueia sites no PC durante as sessões) --regras e sessões--> Servidor caseiro
Servidor caseiro --coach--> LLM (fase 3; Claude via API; só conversa e textos)
```

O PWA guarda os dados no aparelho; o servidor caseiro é opcional na Fase 1 e passa a ser necessário na Fase 2, para enviar as notificações Web Push; ele também faz sincronização e backup entre celular, tablet e PC.

**Truque de pré-compromisso sem código:** configure os limites nativos do Tempo de Uso do iPhone e peça para sua esposa criar o código do Tempo de Uso. Fica parecido com o Deep Focus do Opal, sem programar nada.

**Stack sugerida:** React + TypeScript + Vite, Tailwind, Dexie (IndexedDB), Zustand para estado, vite-plugin-pwa, notificações Web Push (funcionam no iPhone com o PWA adicionado à Tela de Início, iOS 16.4 ou mais novo). Servidor opcional: Node (Fastify) ou Python (FastAPI) + SQLite em Docker.

## Roadmap por fases

Quatro fases, cada uma usável no dia a dia antes de passar para a próxima. Peça ao Claude Code uma fase por vez.

1. **Fase 1, núcleo (MVP).** PWA com onboarding, rotinas e hábitos com player, sessões de foco com timer, pensamentos soltos e ritual de início, previsão vs. realidade com fator de correção de tempo, provas de identidade, check-ins de manhã e noite, motor de regras (estados do hábito, dificuldade adaptativa, tarefa travada) e painel básico.
   - Pronto quando: você usa por 14 dias seguidos sem precisar de outro app de hábitos.
1.5. **Fase 1.5, Têmpera (gamificação).** Ver a seção "Fase 1.5: Têmpera". Entrou antes do escudo porque é a estrutura do app final.
2. **Fase 2, escudo.** Tela de pausa consciente acessível por URL (para os Atalhos do iOS), regras de bloqueio, registro de pausas, extensão de navegador para o PC, notificações insistentes com escada e rotação de mensagens via Web Push, e o servidor de push (homelab ou nuvem Oracle).
   - Pronto quando: abrir um app de distração no iPhone sempre cai na sua tela de pausa.
3. **Fase 3, inteligência.** Coach com LLM (conversa, revisão semanal escrita, sugestão de Jornadas), módulo de estudo com repetição espaçada, gemas, temas e recompensas surpresa, e sincronização com o servidor caseiro. (XP, níveis e temporadas foram antecipados para a Fase 1.5.)
   - Pronto quando: a revisão semanal usa seus dados reais e sugere um ajuste concreto.
4. **Fase 4, bloqueio nativo (opcional).** App iOS em SwiftUI com Screen Time API ou app Android para o tablet, reaproveitando o mesmo modelo de dados.
   - Pronto quando: o bloqueio total funciona com o app fechado.

## Prompt inicial para o Claude Code

Exporte este documento em Markdown, salve como `docs/BLUEPRINT.md` num repositório vazio e cole o prompt abaixo. Ele pede planejamento antes do código e entrega só a Fase 1.

```markdown
Leia docs/BLUEPRINT.md por completo. É o blueprint de um app pessoal de hábitos e foco (uso só meu, sem publicação).

Objetivo agora: implementar apenas a Fase 1 (núcleo/MVP) descrita no roadmap.

Regras:
- Stack: React + TypeScript + Vite, Tailwind, Dexie (IndexedDB), Zustand, vite-plugin-pwa.
- Interface em português do Brasil, mobile-first, pensada para iPhone com o PWA na Tela de Início.
- Tudo local, sem backend e sem serviços de terceiros.
- O motor do coach deve ser um módulo puro em TypeScript (src/engine), sem dependência de UI, com testes em Vitest para cada regra da seção "Motor do coach", para as transições de estado do hábito e para os cálculos e critérios de aceite da seção "Upgrade: previsão e realidade" (src/engine/prediction.ts).
- Limites (80%, 85%, 14 e 21 dias, +5/-5 min) ficam num arquivo de configuração, não fixos no código.
- Textos do coach em arquivos de modelo editáveis, tom sem culpa.
- Nada de texto, imagem ou áudio copiado do Fabulous ou do Opal.

Antes de escrever código:
1. Proponha a estrutura de pastas e o esquema do Dexie com base no Modelo de dados.
2. Liste as telas da Fase 1 e o fluxo entre elas.
3. Espere minha aprovação.

Depois, implemente em commits pequenos, rode os testes a cada etapa e, no fim, me diga como instalar no iPhone.
```

**Dicas de uso:** peça uma fase por sessão; ao fim de cada fase, peça ao Claude Code para atualizar o BLUEPRINT.md com o que mudou; e use o app de verdade por alguns dias antes de pedir a fase seguinte.

## Estado da implementação (Fase 1, 21/12/2026)

O que foi decidido ao implementar, além do texto acima:

- **"2 dias perdidos"** são 2 dias seguidos. Hoje só conta depois de feito (o dia ainda não acabou).
- **Consistência** usa os últimos 14 ou 21 dias **válidos** desde a entrada no estado: dias congelados (modo férias) esticam a janela em vez de contar como perdidos. A versão mínima conta como feita.
- **Recuperação** tem prioridade sobre progresso na mesma avaliação.
- **Força do hábito** no painel: fração de dias feitos nos últimos 21 dias de calendário, sem exigir sequência.
- **Dificuldade adaptativa** só olha sessões posteriores ao último ajuste, para não somar +5 min a cada sessão boa nova. Sessões "só 2 minutos" ficam fora da conta.
- **Focus Score** na Fase 1: concluídas ÷ (concluídas + abandonadas) × 100.
- **Previsão pulada**: a tarefa ainda pode virar prova, mas fica fora do fator de tempo e do erro de chatice.
- **Feedback de chatice** na hora de prever: com 3+ tarefas da categoria, mostra a previsão menos o erro médio da categoria.
- **Taxa de conclusão (30 dias)**: entre as tarefas iniciadas na janela (primeira sessão, ou versão mínima), quantas foram concluídas.
- **Nível de sessão no PWA** (ainda sem bloqueio real): leve encerra livre; firme exige 30 s de espera e o motivo; bloqueio total esconde o botão de encerrar (há uma saída de emergência digitando "encerrar").
- **Desafios** das Jornadas ficaram de fora; as etapas das três Jornadas iniciais são todas hábitos.
- **Gamificação** (XP, gemas) foi para a Fase 3, junto com as recompensas.
- Tabela extra `coachNotes` guarda as mensagens do coach mostradas no Início.

## Fase 1.5: Têmpera (gamificação pessoal)

Inspirada nas mecânicas do Life Reset: 66 Day Habit (programa de 66 dias, missões com XP, níveis, atributos de personagem, temporadas com rank), adaptadas aos princípios da Forja: competição só consigo mesmo, nada de punição e nada de texto, nome ou arte copiados. Decidido em 24/12/2026.

| Mecânica | Como ficou na Forja |
| --- | --- |
| Programa de 66 dias | **Têmpera**: temporada de 66 dias com marcos nos dias 7, 21, 33 e 66 e resumo no fim |
| Missões diárias com XP | Missões = hábitos já começados + as 3 prioridades do dia. Hábito feito 10 XP, versão mínima 5 |
| Níveis | Curva: 100 XP para o nível 2, +50 a cada nível. Títulos de ferreiro (Aprendiz → Lenda da forja) |
| Atributos | Foco, Constância, Corpo e Mente, calculados dos dados que já existem |
| Sequências | Sequência tolerante: 1 dia perdido por semana não quebra |
| Quiz de áreas da vida | Nova Têmpera pode continuar a Jornada atual ou montar um plano por até 4 áreas (sono, corpo, mente, foco, tela, cuidado) |
| Temporadas com ranking | Rank da temporada em metais, do menos ao mais nobre: Ferro, Cobre, Prata, Ouro, Platina |
| Amigos e ranking social | Fora. No lugar: **rival fantasma**, o seu XP no mesmo dia da Têmpera anterior (ou da semana passada) |
| Modo difícil com penalidade | Fora (decisão do usuário) |
| Visual do progresso | **Peça forjada**: de lingote bruto a lâmina acabada em 6 estágios; a cor do metal segue o rank |
| Widgets, meditação, resumos de livros, calorias | Fora (PWA não tem widget no iPhone; o resto foge do foco) |

**Regras do jogo** (valores em `src/engine/config.ts`, seção `game`; código em `src/engine/game/`):

- **XP é calculado a partir dos dados, nunca gravado à parte.** Backup, importação e correções refletem no XP sem migração.
- Fontes de XP: hábito (10 feito, 5 mínimo), tarefa que conta como prova (15) e +10 se era prioridade, sessão concluída (10 + 1 a cada 5 min), sessão "só 2 minutos" ou encerrada com 2+ min (3), check-in de manhã e de noite (5 cada), linha de diário (5), hábito chega a Crescendo (30) e a Automático (100), marcos da Têmpera (25, 50, 75, 150).
- Nunca há XP por tempo de tela evitado.
- **Atributos:** hábitos rendem Constância e o atributo da sua área (sono, corpo e cuidado → Corpo; mente → Mente; foco e tela → Foco). Sessões rendem Foco; tarefas de Estudo rendem Mente, as outras Foco; check-ins e marcos rendem Constância; diário rende Mente.
- **Pontuação da Têmpera** (0 a 100) = média, por dia, da fração de missões feitas. Dias sem missões e dias de férias não contam; hoje só conta depois da primeira missão. Ranks: Ferro 0, Cobre 40, Prata 55, Ouro 70, Platina 85.
- **Marco** só rende bônus se pelo menos metade dos dias até ele tiveram alguma missão feita.
- **Dia ativo** = ao menos uma missão feita. A sequência perdoa 1 dia perdido se não houve outro perdão nos últimos 7 dias; dois dias seguidos perdidos encerram.
- **Plano por áreas:** o primeiro hábito de cada área escolhida, na ordem, depois o segundo de cada uma, até 6 etapas, liberadas como na Jornada (um hábito em construção por rotina).
- A Têmpera é fechada (rank final gravado) ao abrir o resumo depois do dia 66.

**Modelo de dados (v2 do Dexie):** Hábito ganha `area`, `startedOn`, `reachedGrowingOn`, `reachedAutomaticOn`; nova tabela `seasons` (number, startDate, mode, areas, journeyId, closedAt, finalScore, finalRank). A migração preenche esses campos nos hábitos existentes.
