import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { toTaskStats } from '../db/actions';
import { db } from '../db/schema';

export const useProfile = () => useLiveQuery(() => db.profile.get('me'), [], null);

/** Tarefas com estatísticas das sessões (para o motor de previsão). */
export function useTaskStats() {
  return useLiveQuery(async () => toTaskStats(await db.tasks.toArray(), await db.focusSessions.toArray()), [], []);
}

/** Relógio que atualiza a cada `ms`. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    const onVis = () => setNow(Date.now());
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [ms]);
  return now;
}
