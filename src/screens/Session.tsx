import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card } from '../components/ui';
import { addDistractionUrge, addLooseThought, endSession, extendSession } from '../db/actions';
import { db } from '../db/schema';
import { clock, LEVEL_LABEL } from '../lib/format';
import { useNow } from '../lib/hooks';

function chime() {
  try {
    const ctx = new AudioContext();
    [0, 0.25, 0.5].forEach((t, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = [660, 880, 990][i];
      g.gain.setValueAtTime(0.2, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.4);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.4);
    });
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    /* sem som disponível */
  }
}

/** Mantém a tela acesa durante a sessão, quando o navegador permite. */
function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    const req = () => navigator.wakeLock.request('screen').then((l) => (lock = l)).catch(() => {});
    void req();
    const onVis = () => document.visibilityState === 'visible' && void req();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      void lock?.release();
    };
  }, [on]);
}

export default function Session() {
  const { id } = useParams();
  const nav = useNavigate();
  const now = useNow(250);
  const s = useLiveQuery(() => db.focusSessions.get(id!), [id]);
  const task = useLiveQuery(() => (s?.taskId ? db.tasks.get(s.taskId) : undefined), [s?.taskId]);
  const [thought, setThought] = useState('');
  const [quitting, setQuitting] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const chimed = useRef(false);
  useWakeLock(!!s && !s.endedAt);

  const remaining = s ? s.startedAt + s.plannedMin * 60_000 - now : 0;
  const over = !!s && remaining <= 0;
  useEffect(() => {
    if (over && !chimed.current) {
      chimed.current = true;
      chime();
    }
    if (!over) chimed.current = false;
  }, [over]);

  if (s === undefined) return null;
  if (!s) {
    nav('/', { replace: true });
    return null;
  }
  if (s.endedAt) {
    nav(`/sessao/${s.id}/fim`, { replace: true });
    return null;
  }

  const progress = Math.min(1, (now - s.startedAt) / (s.plannedMin * 60_000));
  const finish = async (outcome: 'concluida' | 'abandonada') => {
    await endSession(s.id, outcome, outcome === 'abandonada' ? reason : undefined);
    nav(`/sessao/${s.id}/fim`, { replace: true });
  };
  const waitLeft = quitting ? Math.max(0, 30 - Math.floor((now - quitting) / 1000)) : 0;

  return (
    <div className="min-h-screen flex flex-col pt-safe pb-safe px-5 mx-auto max-w-md">
      <header className="flex justify-between items-center py-2 text-sm text-stone-400">
        <span>{s.quickStart ? 'Só 2 minutos' : LEVEL_LABEL[s.level]}</span>
        {s.location && <span>{s.location}</span>}
      </header>

      <main className="flex-1 flex flex-col items-center justify-center text-center">
        {task && <p className="text-stone-400 text-sm">{task.title}</p>}
        <h1 className="text-xl font-semibold mt-1">{s.goal}</h1>
        <div className="relative mt-8 w-64 h-64">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            <circle cx="50" cy="50" r="45" fill="none" stroke="#292524" strokeWidth="6" />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke={over ? '#34d399' : '#f97316'}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 45}
              strokeDashoffset={2 * Math.PI * 45 * (1 - progress)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-5xl font-mono tabular-nums">{over ? 'Tempo!' : clock(remaining)}</span>
            {over && <span className="text-sm text-stone-400 mt-1">+{clock(-remaining)}</span>}
          </div>
        </div>

        {over && (
          <div className="flex gap-2 mt-6">
            <Button onClick={() => finish('concluida')}>Concluir sessão</Button>
            <Button variant="secondary" onClick={() => extendSession(s.id, 5)}>
              +5 min
            </Button>
          </div>
        )}
      </main>

      <Card className="mb-3">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (thought.trim()) void addLooseThought(s.id, thought.trim());
            setThought('');
          }}
        >
          <input className="input" placeholder="Pensamento solto? Anote e volte" value={thought} onChange={(e) => setThought(e.target.value)} />
          <Button variant="secondary" type="submit">
            ↵
          </Button>
        </form>
        {s.looseThoughts.length > 0 && <p className="text-xs text-stone-500 mt-2">{s.looseThoughts.length} anotado(s) para depois</p>}
      </Card>

      <div className="flex justify-between items-center pb-4">
        <button className="text-sm text-stone-400 py-2" onClick={() => addDistractionUrge(s.id)}>
          Deu vontade de me distrair {s.distractionUrges > 0 && `(${s.distractionUrges})`}
        </button>
        {!over && (s.level !== 'total' || s.quickStart) && quitting === null && (
          <button
            className="text-sm text-stone-500 py-2"
            onClick={() => (s.level === 'firme' && !s.quickStart ? setQuitting(Date.now()) : finish('abandonada'))}
          >
            Encerrar
          </button>
        )}
        {s.quickStart && !over && (
          <button className="text-sm text-brasa-400 py-2" onClick={() => finish('concluida')}>
            Já peguei o ritmo
          </button>
        )}
      </div>

      {s.level === 'total' && !over && !s.quickStart && (
        <details className="pb-4 text-xs text-stone-600">
          <summary>Emergência</summary>
          <p className="mt-2">Digite "encerrar" para sair do bloqueio total.</p>
          <div className="flex gap-2 mt-2">
            <input className="input" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
            <Button variant="danger" disabled={confirmText.trim().toLowerCase() !== 'encerrar'} onClick={() => finish('abandonada')}>
              Sair
            </Button>
          </div>
        </details>
      )}

      {quitting !== null && (
        <div className="fixed inset-0 bg-stone-950/90 flex items-end z-30">
          <div className="w-full max-w-md mx-auto p-5 pb-safe space-y-3">
            <p className="text-lg">Antes de sair: o que está puxando você?</p>
            <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motivo" />
            <Button block variant="danger" disabled={waitLeft > 0 || !reason.trim()} onClick={() => finish('abandonada')}>
              {waitLeft > 0 ? `Aguarde ${waitLeft} s` : 'Encerrar sessão'}
            </Button>
            <Button block onClick={() => setQuitting(null)}>
              Voltar para a tarefa
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
