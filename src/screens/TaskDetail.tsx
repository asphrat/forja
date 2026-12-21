import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge, Button, Card, Chips, Scale, Screen, Section } from '../components/ui';
import { completeTask, deleteTask, message, postponeTask, reopenTask, startSession, updateTask } from '../db/actions';
import { correctedMinutes, correctionFactor, isProof, shouldSplit } from '../engine/prediction';
import { isStuck } from '../engine/stuckTask';
import { minutes } from '../lib/format';
import { useProfile, useTaskStats } from '../lib/hooks';
import { useSessionDraft } from '../store/sessionDraft';

const PRIORITIES = [
  { value: '1', label: 'Alta' },
  { value: '2', label: 'Média' },
  { value: '3', label: 'Baixa' },
];

export default function TaskDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const profile = useProfile();
  const stats = useTaskStats();
  const setDraft = useSessionDraft((s) => s.setDraft);
  const [step, setStep] = useState('');
  const [discomfort, setDiscomfort] = useState<string>();
  const [finishing, setFinishing] = useState(false);
  const [boredom, setBoredom] = useState<number>();

  const t = stats.find((x) => x.id === id);
  if (!profile || !t) return null;

  const factor = correctionFactor(stats, t.category);
  const corrected = t.predictedMin !== undefined ? correctedMinutes(t.predictedMin, factor.value) : undefined;
  const stuck = isStuck(t);

  const startFocus = () => {
    setDraft({ taskId: t.id, goal: t.steps.find((s) => !s.done)?.text ?? '', plannedMin: profile.sessionDurationMin, level: 'leve' });
    nav(t.predictedMin === undefined && !t.predictionSkipped ? `/tarefas/${t.id}/prever` : '/sessao/ritual');
  };

  const twoMinutes = async () => {
    if (stuck) await updateTask(t.id, { discomfort, stuckPromptedAtPostpones: t.postpones });
    const sid = await startSession({
      taskId: t.id,
      goal: t.steps.find((s) => !s.done)?.text || `Só 2 minutos de ${t.title}`,
      level: 'leve',
      plannedMin: 2,
      ritualDone: false,
      environmentChecked: [],
      environmentTotal: 0,
      quickStart: true,
    });
    nav(`/sessao/${sid}`);
  };

  const finish = async (minimalDone: boolean) => {
    await completeTask(t.id, { actualBoredom: boredom, minimalDone });
    setFinishing(false);
  };

  return (
    <Screen title="Tarefa" back>
      <input
        className="w-full bg-transparent text-2xl font-semibold outline-none"
        value={t.title}
        onChange={(e) => updateTask(t.id, { title: e.target.value })}
      />
      <div className="flex gap-2 mt-2 flex-wrap">
        <Badge>{t.category}</Badge>
        {t.completed && <Badge tone="green">concluída</Badge>}
        {isProof(t) && <Badge tone="green">prova</Badge>}
        {t.postpones > 0 && <Badge tone="amber">adiada {t.postpones}×</Badge>}
      </div>

      {stuck && !t.completed && (
        <Card className="mt-4 border-amber-700 bg-amber-950/30">
          <p>{message(profile, 'tarefa_travada', { tarefa: t.title })}</p>
          <textarea
            className="input mt-3"
            rows={2}
            placeholder="Ex.: não sei por onde começar, é chata, tenho medo de errar…"
            value={discomfort ?? t.discomfort ?? ''}
            onChange={(e) => setDiscomfort(e.target.value)}
          />
          <div className="flex gap-2 mt-3 flex-wrap">
            <Button variant="secondary" onClick={twoMinutes}>
              Só 2 minutos
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                void updateTask(t.id, { discomfort, stuckPromptedAtPostpones: t.postpones });
                document.getElementById('passo')?.focus();
              }}
            >
              Quebrar em passos
            </Button>
          </div>
        </Card>
      )}

      {corrected !== undefined && (
        <Card className="mt-4">
          <p className="text-sm">
            Você estimou {minutes(t.predictedMin!)}. Pelo histórico ({factor.value.toFixed(1).replace('.', ',')}×,{' '}
            {factor.scope === 'categoria' ? `fator de ${t.category}` : 'fator geral'}), conte com <b>{minutes(corrected)}</b>.
          </p>
          {shouldSplit(corrected) && !t.completed && (
            <p className="text-sm text-amber-200 mt-2">{message(profile, 'tarefa_grande', { tarefa: t.title, minutos: corrected })}</p>
          )}
          {t.actualMin > 0 && <p className="text-xs text-stone-400 mt-2">Até agora: {minutes(t.actualMin)} em sessões.</p>}
        </Card>
      )}

      {!t.completed && !finishing && (
        <div className="grid grid-cols-2 gap-2 mt-4">
          <Button className="col-span-2" onClick={startFocus}>
            Iniciar sessão de foco
          </Button>
          <Button variant="secondary" onClick={twoMinutes}>
            Só 2 minutos
          </Button>
          <Button variant="secondary" onClick={() => setFinishing(true)}>
            Concluir
          </Button>
          <Button variant="ghost" className="col-span-2" onClick={() => postponeTask(t.id)}>
            Adiar para depois
          </Button>
        </div>
      )}

      {finishing && (
        <Card className="mt-4 space-y-3">
          <p className="font-medium">Quão chata ela foi de verdade?</p>
          <Scale min={1} max={10} value={boredom} onChange={setBoredom} low="tranquila" high="muito chata" />
          {t.predictedBoredom !== undefined && boredom !== undefined && (
            <p className="text-sm text-stone-400">
              Você tinha previsto {t.predictedBoredom}.{' '}
              {t.predictedBoredom > boredom ? 'Foi menos chata do que parecia.' : t.predictedBoredom < boredom ? 'Foi mais chata do que parecia.' : 'Previsão certeira.'}
            </p>
          )}
          <Button block onClick={() => finish(false)}>
            Concluir
          </Button>
          {t.actualMin < 2 && (
            <Button block variant="secondary" onClick={() => finish(true)}>
              Concluir: fiz a versão mínima
            </Button>
          )}
          {t.actualMin < 2 && <p className="text-xs text-stone-500">Sem sessão e sem versão mínima, a tarefa não conta como prova.</p>}
          <Button block variant="ghost" onClick={() => setFinishing(false)}>
            Cancelar
          </Button>
        </Card>
      )}

      {t.completed && (
        <Button variant="ghost" className="mt-4" onClick={() => reopenTask(t.id)}>
          Reabrir tarefa
        </Button>
      )}

      <Section title="Passos">
        {t.steps.map((s, i) => (
          <div key={i} className="flex items-center gap-3">
            <button
              className={s.done ? 'text-emerald-400' : 'text-stone-500'}
              onClick={() => updateTask(t.id, { steps: t.steps.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })}
            >
              {s.done ? '●' : '○'}
            </button>
            <span className={`flex-1 ${s.done ? 'line-through text-stone-500' : ''}`}>{s.text}</span>
            <button className="text-stone-600" onClick={() => updateTask(t.id, { steps: t.steps.filter((_, j) => j !== i) })}>
              ✕
            </button>
          </div>
        ))}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!step.trim()) return;
            void updateTask(t.id, { steps: [...t.steps, { text: step.trim(), done: false }] });
            setStep('');
          }}
        >
          <input id="passo" className="input" placeholder="Próximo passo pequeno" value={step} onChange={(e) => setStep(e.target.value)} />
          <Button variant="secondary" type="submit">
            +
          </Button>
        </form>
      </Section>

      <Section title="Detalhes">
        <span className="label">Prioridade</span>
        <Chips options={PRIORITIES} value={String(t.priority)} onChange={(v) => updateTask(t.id, { priority: Number(v) })} />
        <span className="label mt-3">Categoria</span>
        <Chips options={profile.categories.map((c) => ({ value: c, label: c }))} value={t.category} onChange={(category) => updateTask(t.id, { category })} />
      </Section>

      <Button
        variant="ghost"
        className="mt-8 text-red-300"
        onClick={async () => {
          if (confirm('Apagar esta tarefa?')) {
            await deleteTask(t.id);
            nav('/tarefas');
          }
        }}
      >
        Apagar tarefa
      </Button>
    </Screen>
  );
}
