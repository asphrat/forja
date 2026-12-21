import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/ui';
import { logHabit, todayKey } from '../db/actions';
import { db } from '../db/schema';
import type { HabitLogStatus } from '../engine/types';
import { clock } from '../lib/format';
import { useNow } from '../lib/hooks';
import { usePlayer } from '../store/player';

export default function Player() {
  const { routineId } = useParams();
  const nav = useNavigate();
  const now = useNow(500);
  const { index, stepStartedAt, start, next, prev, stop, routineId: playing } = usePlayer();
  const today = todayKey();
  const data = useLiveQuery(async () => {
    const routine = await db.routines.get(routineId!);
    const habits = (await db.habits.where('routineId').equals(routineId!).toArray())
      .filter((h) => h.state !== 'proposto')
      .sort((a, b) => Number(b.favorite) - Number(a.favorite) || a.order - b.order);
    const logs = await db.habitLogs.where('date').equals(today).toArray();
    return { routine, habits, logs };
  }, [routineId, today]);

  useEffect(() => {
    if (playing !== routineId) start(routineId!);
  }, [playing, routineId, start]);

  if (!data) return null;
  const close = () => {
    stop();
    nav(-1);
  };
  const h = data.habits[index];

  if (!h) {
    const done = data.logs.filter((l) => data.habits.some((x) => x.id === l.habitId) && (l.status === 'feito' || l.status === 'minimo'));
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center pt-safe pb-safe">
        <div className="text-6xl mb-4">🔥</div>
        <h1 className="text-2xl font-semibold">Rotina concluída</h1>
        <p className="text-stone-400 mt-2">
          {done.length} de {data.habits.length} hábitos feitos hoje.
        </p>
        <Button className="mt-8" onClick={close}>
          Fechar
        </Button>
      </div>
    );
  }

  const status = data.logs.find((l) => l.habitId === h.id)?.status;
  const mainIsMinimal = h.state === 'minimo' || h.state === 'recuperacao';
  const elapsed = now - stepStartedAt;
  const target = (mainIsMinimal ? Math.min(2, h.durationMin) : h.durationMin) * 60_000;
  const mark = async (s: HabitLogStatus) => {
    await logHabit(h.id, s);
    next();
  };

  return (
    <div className="min-h-screen flex flex-col pt-safe pb-safe px-5 mx-auto max-w-md">
      <header className="flex items-center justify-between py-2">
        <button className="text-stone-400 text-lg" onClick={close}>
          ✕
        </button>
        <span className="text-sm text-stone-400">
          {data.routine?.name} · {index + 1}/{data.habits.length}
        </span>
        <button className="text-stone-400 text-sm disabled:opacity-30" disabled={index === 0} onClick={prev}>
          ‹ anterior
        </button>
      </header>
      <div className="flex gap-1 mt-2">
        {data.habits.map((x, i) => (
          <div key={x.id} className={`h-1 flex-1 rounded-full ${i < index ? 'bg-brasa-500' : i === index ? 'bg-brasa-400/60' : 'bg-stone-700'}`} />
        ))}
      </div>

      <main className="flex-1 flex flex-col justify-center text-center">
        <p className="text-stone-400 text-sm">{h.anchor}</p>
        <h1 className="text-3xl font-bold mt-2">{h.name}</h1>
        <p className="mt-4 text-lg text-stone-200">{mainIsMinimal ? h.minimal : h.full}</p>
        {!mainIsMinimal && <p className="text-sm text-stone-500 mt-1">Mínimo: {h.minimal}</p>}
        <div className={`mt-8 text-5xl font-mono tabular-nums ${elapsed >= target ? 'text-emerald-400' : 'text-stone-300'}`}>
          {clock(elapsed)}
        </div>
        <p className="text-xs text-stone-500 mt-1">meta: {clock(target)}</p>
        {status && <p className="text-sm text-emerald-400 mt-4">Já registrado hoje: {status}</p>}
      </main>

      <div className="space-y-2 pb-4">
        <Button block onClick={() => mark('feito')}>
          Fiz {mainIsMinimal ? '' : 'completo'}
        </Button>
        {!mainIsMinimal && (
          <Button block variant="secondary" onClick={() => mark('minimo')}>
            Fiz a versão mínima
          </Button>
        )}
        <Button block variant="ghost" onClick={() => mark('pulado')}>
          Pular hoje
        </Button>
      </div>
    </div>
  );
}
