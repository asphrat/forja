import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Section } from '../components/ui';
import { acceptProposal, dismissNote, isOnVacation, message, todayKey } from '../db/actions';
import { db } from '../db/schema';
import { freshStartReasons } from '../engine/freshStart';
import { completionRate, proofCount } from '../engine/prediction';
import { isStuck } from '../engine/stuckTask';
import type { Period } from '../engine/types';
import { greeting, longDate, pct } from '../lib/format';
import { useProfile, useTaskStats } from '../lib/hooks';
import { useSessionDraft } from '../store/sessionDraft';

const periodNow = (h = new Date().getHours()): Period => (h < 12 ? 'manha' : h < 18 ? 'tarde' : 'noite');
const PERIOD_NAME = { manha: 'da manhã', tarde: 'da tarde', noite: 'da noite' };
const FRESH_LABEL = { segunda: 'É segunda-feira', dia1: 'É dia 1', aniversario: 'É seu aniversário' };

export default function Home() {
  const nav = useNavigate();
  const profile = useProfile();
  const stats = useTaskStats();
  const setDraft = useSessionDraft((s) => s.setDraft);
  const today = todayKey();

  const data = useLiveQuery(async () => {
    const [journal, habits, logs, notes, active] = await Promise.all([
      db.journal.get(today),
      db.habits.toArray(),
      db.habitLogs.where('date').equals(today).toArray(),
      db.coachNotes.where('seen').equals(0).reverse().sortBy('createdAt'),
      db.focusSessions.orderBy('startedAt').reverse().limit(3).toArray(),
    ]);
    return { journal, habits, logs, notes, active: active.find((s) => !s.endedAt) };
  }, [today]);

  if (!profile || !data) return null;

  const hour = new Date().getHours();
  const period = periodNow(hour);
  const loggedIds = new Set(data.logs.map((l) => l.habitId));
  const pendingNow = data.habits.filter((h) => h.routineId === period && h.state !== 'proposto' && !loggedIds.has(h.id));
  const tasksById = new Map(stats.map((t) => [t.id, t]));
  const priorities = (data.journal?.priorities ?? []).map((id) => tasksById.get(id)).filter((t) => !!t);
  const nextPriority = priorities.find((t) => !t.completed);
  const vacation = isOnVacation(profile);

  const fresh = freshStartReasons(today, profile.birthday);
  const proposal = data.habits.find((h) => h.state === 'proposto');
  const stuck = stats.filter((t) => isStuck(t)).slice(0, 2);

  const focusOn = (taskId?: string, goal = '') => {
    setDraft({ taskId, goal, plannedMin: profile.sessionDurationMin, level: 'leve' });
    const t = taskId ? tasksById.get(taskId) : undefined;
    nav(t && t.predictedMin === undefined && !t.predictionSkipped ? `/tarefas/${taskId}/prever` : '/sessao/ritual');
  };

  // Uma única ação principal.
  let main: { label: string; hint?: string; go: () => void };
  if (data.active) {
    main = { label: 'Voltar para a sessão', hint: data.active.goal, go: () => nav(`/sessao/${data.active!.id}`) };
  } else if (!data.journal?.morningAt && hour >= 4 && hour < 12) {
    main = { label: 'Check-in da manhã', hint: 'Escolha as 3 prioridades do dia', go: () => nav('/checkin/manha') };
  } else if (pendingNow.length > 0 && !vacation) {
    main = {
      label: `Rotina ${PERIOD_NAME[period]}`,
      hint: `${pendingNow.length} ${pendingNow.length === 1 ? 'hábito' : 'hábitos'} pendente${pendingNow.length === 1 ? '' : 's'}`,
      go: () => nav(`/rotinas/${period}/player`),
    };
  } else if (nextPriority) {
    main = { label: `Focar: ${nextPriority.title}`, hint: 'Próxima prioridade do dia', go: () => focusOn(nextPriority.id) };
  } else if (!data.journal?.eveningAt && hour >= 18) {
    main = { label: 'Check-in da noite', hint: 'Revisão e uma linha de diário', go: () => nav('/checkin/noite') };
  } else {
    main = { label: 'Nova sessão de foco', hint: message(profile, 'inicio_vazio'), go: () => focusOn() };
  }

  const proofs = proofCount(stats);
  const rate = completionRate(stats, Date.now());
  const phrase = profile.identityPhrase.replace(/^sou alguém que\s*/i, '');

  return (
    <div className="mx-auto max-w-md px-4 pt-safe pb-28">
      <header className="flex items-start justify-between mb-6">
        <div>
          <p className="text-stone-400 text-sm first-letter:uppercase">{longDate()}</p>
          <h1 className="text-2xl font-semibold">
            {greeting()}, {profile.name}
          </h1>
        </div>
        <button aria-label="Ajustes" onClick={() => nav('/ajustes')} className="text-2xl text-stone-400 p-1">
          ⚙
        </button>
      </header>

      {vacation && (
        <Card className="mb-4 border-sky-800 bg-sky-950/40 text-sky-200 text-sm">
          Modo férias ligado: hábitos congelados, sem perder progresso.
        </Card>
      )}

      <button
        onClick={main.go}
        className="w-full text-left rounded-3xl bg-gradient-to-br from-brasa-500 to-orange-700 text-stone-950 p-6 shadow-lg shadow-orange-900/30 active:scale-[0.99] transition"
      >
        <div className="text-2xl font-bold leading-tight">{main.label}</div>
        {main.hint && <div className="mt-1 text-stone-900/80">{main.hint}</div>}
      </button>

      <Card className="mt-4 text-center">
        <div className="text-5xl font-bold text-brasa-400">{proofs}</div>
        <div className="text-stone-300 mt-1">
          {proofs === 1 ? 'prova' : 'provas'} de que você {phrase || profile.identityPhrase}
        </div>
        <div className="text-xs text-stone-500 mt-2">Taxa de conclusão em 30 dias: {pct(rate)}</div>
      </Card>

      {data.notes.length > 0 && (
        <Section title="Do coach">
          {data.notes.slice(0, 3).map((n) => (
            <Card key={n.id} className="flex gap-3 items-start">
              <span className="text-xl">🔨</span>
              <p className="flex-1 text-sm">{n.text}</p>
              <button aria-label="Dispensar" className="text-stone-500 px-1" onClick={() => dismissNote(n.id!)}>
                ✕
              </button>
            </Card>
          ))}
        </Section>
      )}

      {proposal && fresh.length > 0 && (
        <Section title="Dia de recomeço">
          <Card>
            <p className="text-sm text-stone-400">{FRESH_LABEL[fresh[0]]}.</p>
            <p className="mt-1">{message(profile, 'proposta_recomeco', { habito: proposal.name })}</p>
            {proposal.why && <p className="text-sm text-stone-400 mt-2">{proposal.why}</p>}
            <div className="flex gap-2 mt-3">
              <Button
                onClick={async () => {
                  const r = await acceptProposal(proposal.id);
                  if (r === 'rotina_ocupada') alert('Essa rotina já tem um hábito em construção. Veja em Rotinas.');
                }}
              >
                Aceitar
              </Button>
              <Button variant="ghost" onClick={() => nav('/rotinas')}>
                Ver rotinas
              </Button>
            </div>
          </Card>
        </Section>
      )}

      {stuck.length > 0 && (
        <Section title="Travadas">
          {stuck.map((t) => (
            <Card key={t.id} onClick={() => nav(`/tarefas/${t.id}`)}>
              <p className="text-sm">{message(profile, 'tarefa_travada', { tarefa: t.title })}</p>
            </Card>
          ))}
        </Section>
      )}

      {priorities.length > 0 && (
        <Section title="Prioridades de hoje">
          {priorities.map((t) => (
            <Card key={t.id} onClick={() => nav(`/tarefas/${t.id}`)} className="flex items-center gap-3">
              <span className={t.completed ? 'text-emerald-400' : 'text-stone-500'}>{t.completed ? '●' : '○'}</span>
              <span className={`flex-1 ${t.completed ? 'line-through text-stone-500' : ''}`}>{t.title}</span>
            </Card>
          ))}
        </Section>
      )}

      <div className="grid grid-cols-2 gap-2 mt-6">
        <Button variant="secondary" onClick={() => nav('/checkin/manha')}>
          ☀ Check-in manhã
        </Button>
        <Button variant="secondary" onClick={() => nav('/checkin/noite')}>
          ☾ Check-in noite
        </Button>
      </div>
    </div>
  );
}
