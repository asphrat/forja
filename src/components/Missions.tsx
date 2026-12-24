import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { logHabit, undoHabitLog } from '../db/actions';
import { db } from '../db/schema';
import { config } from '../engine/config';
import type { Mission } from '../engine/game';
import { Card } from './ui';

const X = config.game.xp;

/** Lista de missões do dia: hábitos (marcar direto) e prioridades (abrem a tarefa). */
export function Missions({ missions, disabled }: { missions: Mission[]; disabled?: boolean }) {
  const nav = useNavigate();
  const names = useLiveQuery(async () => {
    const habits = await db.habits.bulkGet(missions.filter((m) => m.kind === 'habito').map((m) => m.id));
    const tasks = await db.tasks.bulkGet(missions.filter((m) => m.kind === 'prioridade').map((m) => m.id));
    const map = new Map<string, { name: string; growing: boolean; minimal: string }>();
    for (const h of habits) if (h) map.set(h.id, { name: h.name, growing: h.state === 'crescendo' || h.state === 'automatico', minimal: h.minimal });
    for (const t of tasks) if (t) map.set(t.id, { name: t.title, growing: false, minimal: '' });
    return map;
  }, [missions.map((m) => m.id).join()]);
  if (!names) return null;

  const done = missions.filter((m) => m.done).length;
  return (
    <div className="space-y-2">
      <div className="h-1.5 rounded-full bg-stone-800 overflow-hidden">
        <div className="h-full bg-brasa-500 transition-all" style={{ width: `${missions.length ? (done / missions.length) * 100 : 0}%` }} />
      </div>
      {missions.map((m) => {
        const info = names.get(m.id);
        if (!info) return null;
        const reward = m.kind === 'habito' ? `+${X.habitFull}` : `+${X.taskProof + X.priorityBonus}`;
        if (m.kind === 'prioridade') {
          return (
            <Card key={m.id} onClick={() => nav(`/tarefas/${m.id}`)} className="flex items-center gap-3 py-3">
              <span className={m.done ? 'text-emerald-400' : 'text-stone-500'}>{m.done ? '◆' : '◇'}</span>
              <span className={`flex-1 ${m.done ? 'line-through text-stone-500' : ''}`}>{info.name}</span>
              <span className="text-xs text-amber-300/80 tabular-nums">{m.done ? '' : `${reward} XP`}</span>
            </Card>
          );
        }
        return (
          <Card key={m.id} className="flex items-center gap-3 py-3">
            <button
              aria-label={m.done ? 'Desfazer' : 'Marcar feito'}
              disabled={disabled}
              onClick={() => (m.done ? undoHabitLog(m.id) : logHabit(m.id, 'feito'))}
              className={`w-7 h-7 rounded-full border-2 grid place-items-center ${m.done ? 'bg-emerald-500 border-emerald-500 text-stone-950' : 'border-stone-500'}`}
            >
              {m.done ? '✓' : ''}
            </button>
            <div className="flex-1 min-w-0">
              <div className={`truncate ${m.done ? 'line-through text-stone-500' : ''}`}>{info.name}</div>
              {m.done && m.minimal && <div className="text-xs text-stone-500">versão mínima</div>}
            </div>
            {!m.done && info.growing && (
              <button disabled={disabled} className="text-xs rounded-full border border-stone-600 px-2 py-1 text-stone-300" onClick={() => logHabit(m.id, 'minimo')}>
                mínimo +{X.habitMinimal}
              </button>
            )}
            <span className="text-xs text-amber-300/80 tabular-nums w-12 text-right">{m.done ? '' : `${reward} XP`}</span>
          </Card>
        );
      })}
    </div>
  );
}
