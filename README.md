# Forja

Coach pessoal de foco e hábitos: rotinas no estilo Fabulous, proteção da atenção no estilo Opal e um motor de regras baseado em ciência comportamental. Uso pessoal, tudo local no aparelho.

O blueprint completo está em [`docs/BLUEPRINT.md`](docs/BLUEPRINT.md). Este repositório implementa a **Fase 1 (núcleo/MVP)**.

## Rodar

```bash
npm install
npm run dev        # desenvolvimento em http://localhost:5173
npm test           # testes do motor e do banco (Vitest)
npm run build      # gera dist/ (PWA com service worker)
npm run preview    # serve dist/ em http://localhost:4173
```

## Estrutura

```
src/engine/     motor puro em TypeScript, sem UI e sem banco (com testes)
  config.ts       todos os limites (80%, 85%, 14/21 dias, ±5 min…)
  habitState.ts   máquina de estados do hábito e força do hábito
  prediction.ts   previsão vs. realidade, fator de correção, provas
  …               uma regra do motor por arquivo
src/content/    Jornadas (JSON) e mensagens do coach por tom (JSON)
src/db/         esquema Dexie (IndexedDB), ações do app e backup
src/store/      Zustand (rascunho da sessão, player de rotina)
src/screens/    uma tela por arquivo
```

Para mudar limites do motor, edite `src/engine/config.ts`. Para mudar textos padrão do coach, edite `src/content/messages/*.json`; os textos também podem ser editados dentro do app (Ajustes → Mensagens do coach).

## Instalar no iPhone

O iPhone só instala um PWA servido por **HTTPS**. Os dados continuam só no aparelho: o servidor entrega apenas os arquivos do app.

1. **Publique a pasta `dist/`** num destes lugares:
   - **Cloudflare Workers** (grátis, aceita repositório privado): conecte o repositório, comando de build `npm run build`, comando de deploy `npx wrangler deploy`. O arquivo `wrangler.jsonc` já diz para servir `dist/` e devolver `index.html` nas rotas do app.
   - **Netlify** (grátis): comando de build `npm run build`, pasta de saída `dist`, e uma regra de redirecionamento `/* /index.html 200` para as rotas.
   - **Seu homelab**: sirva `dist/` com Caddy (HTTPS automático) ou atrás do Tailscale com `tailscale serve`. Qualquer servidor precisa devolver `index.html` para rotas desconhecidas.
2. No iPhone, abra o endereço no **Safari**.
3. Toque em **Compartilhar → Adicionar à Tela de Início**.
4. Abra a Forja pelo ícone (assim ela roda em tela cheia e guarda os dados).

Dicas:
- Faça **backup** de vez em quando em Ajustes → Exportar backup. O iOS pode apagar dados de sites que ficam muitas semanas sem uso, e reinstalar o PWA começa do zero.
- Atualizações chegam sozinhas: ao publicar uma versão nova, o app se atualiza na próxima abertura.
- Durante a sessão de foco a tela fica acesa quando o iOS permite (Wake Lock).

## O que a Fase 1 cobre

- Onboarding com 5 perguntas, frase de identidade e aniversário.
- Jornadas com etapas; um hábito em construção por rotina; propostas em dias de recomeço.
- Rotinas manhã/tarde/noite, player tela a tela, favoritos e modo férias.
- Tarefas com passos, adiamentos e a pergunta da tarefa travada; botão "só 2 minutos".
- Previsão vs. realidade (chatice e tempo), fator de correção de tempo, provas de identidade.
- Ritual de início (movimento, checklist de ambiente que cresce aos poucos, intenção, local).
- Sessão de foco com timer, pensamentos soltos e níveis leve/firme/bloqueio total.
- Check-ins de manhã (3 prioridades, cabe no dia?) e de noite (humor, revisão, gratidão).
- Painel: Focus Score, foco da semana, força dos hábitos, previsto × real, melhores horários e locais, efeito do ritual.
- Motor de regras: estados do hábito, dificuldade adaptativa, tarefa travada, datas de recomeço, tom sem culpa.

## Fase 1.5: Têmpera

- Temporadas de 66 dias com marcos, rank em metais (Ferro → Platina) e resumo final.
- Missões do dia com XP, níveis com títulos de ferreiro e aviso de XP.
- Ficha de personagem com 4 atributos, sequência tolerante e rival fantasma.
- Nova Têmpera pela Jornada atual ou pelo quiz de áreas da vida.
- Peça forjada que evolui ao longo da temporada.

Regras e valores em `src/engine/game/` e na seção `game` de `src/engine/config.ts`.

Ficam para a Fase 2: escudo de atenção (pausa consciente via Atalhos do iOS), regras de bloqueio, extensão de navegador e notificações Web Push.
