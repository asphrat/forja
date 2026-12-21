import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Scale, Screen } from '../components/ui';
import { completeTask, message, rateSession } from '../db/actions';
import { db } from '../db/schema';
import { minutes } from '../lib/format';
import { useProfile } from '../lib/hooks';
import { useSessionDraft } from '../store/sessionDraft';

export default function SessionEnd() {
  const { id } = useParams();
  const nav = useNavigate();
  const profile = useProfile();
  const setDraft = useSessionDraft((s) => s.setDraft);
  const s = useLiveQuery(() => db.focusSessions.get(id!), [id]);
  const task = useLiveQuery(() => (s?.taskId ? db.tasks.get(s.taskId) : undefined), [s?.taskId]);
  const [rating, setRating] = useState<number>();
  const [taskDone, setTaskDone] = useState<boolean>();
  const [boredom, setBoredom] = useState<number>();
  if (!s || !profile) return null;

  const needsBoredom = !!task && taskDone === true;
  const ok = rating !== undefined && (!task || task.completed === 1 || taskDone !== undefined) && (!needsBoredom || boredom !== undefined);

  const save = async () => {
    await rateSession(s.id, rating!);
    if (task && taskDone) await completeTask(task.id, { actualBoredom: boredom });
    nav('/', { replace: true });
  };

  const continueFull = async () => {
    await rateSession(s.id, rating ?? 3);
    setDraft({ taskId: s.taskId, goal: s.goal.replace(/^Só 2 minutos de /, ''), plannedMin: profile.sessionDurationMin, level: 'leve' });
    nav(task && task.predictedMin === undefined && !task.predictionSkipped ? `/tarefas/${task.id}/prever` : '/sessao/ritual', { replace: true });
  };

  return (
    <Screen title={s.completed ? 'Sessão concluída' : 'Sessão encerrada'}>
      <Card className="text-center">
        <div className="text-4xl mb-2">{s.completed ? '🔥' : '🪵'}</div>
        <p>{message(profile, s.completed ? 'sessao_concluida' : 'sessao_abandonada')}</p>
        <p className="text-sm text-stone-400 mt-2">
          {minutes(s.actualMin)} de foco · {s.goal}
        </p>
      </Card>

      {s.looseThoughts.length > 0 && (
        <Card className="mt-3">
          <p className="text-sm text-stone-400 mb-1">Pensamentos soltos para depois:</p>
          <ul className="text-sm list-disc pl-5 space-y-1">
            {s.looseThoughts.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-6">
        <p className="font-medium mb-2">Quanto rendeu?</p>
        <Scale min={1} max={5} value={rating} onChange={setRating} low="nada" high="muito" />
      </div>

      {task && task.completed === 0 && (
        <div className="mt-6">
          <p className="font-medium mb-2">Terminou a tarefa “{task.title}”?</p>
          <div className="flex gap-2">
            <Button variant={taskDone === true ? 'primary' : 'secondary'} className="flex-1" onClick={() => setTaskDone(true)}>
              Sim
            </Button>
            <Button variant={taskDone === false ? 'primary' : 'secondary'} className="flex-1" onClick={() => setTaskDone(false)}>
              Ainda não
            </Button>
          </div>
        </div>
      )}

      {needsBoredom && (
        <div className="mt-6">
          <p className="font-medium mb-2">Quão chata foi de verdade?</p>
          <Scale min={1} max={10} value={boredom} onChange={setBoredom} low="tranquila" high="muito chata" />
          {task.predictedBoredom !== undefined && boredom !== undefined && (
            <p className="text-sm text-stone-400 mt-2">
              Previsão: {task.predictedBoredom}. Real: {boredom}.
              {task.predictedBoredom > boredom && ' Foi menos chata do que parecia.'}
            </p>
          )}
        </div>
      )}

      <div className="space-y-2 mt-8">
        <Button block disabled={!ok} onClick={save}>
          Salvar
        </Button>
        {s.quickStart && (
          <Button block variant="secondary" onClick={continueFull}>
            Embalei: sessão completa
          </Button>
        )}
      </div>
    </Screen>
  );
}
