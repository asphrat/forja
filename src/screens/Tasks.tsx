import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Chips, Empty, Screen, Section } from '../components/ui';
import { addTask } from '../db/actions';
import { correctedMinutes, correctionFactor, isProof } from '../engine/prediction';
import { isStuck } from '../engine/stuckTask';
import { minutes } from '../lib/format';
import { useProfile, useTaskStats } from '../lib/hooks';

export default function Tasks() {
  const nav = useNavigate();
  const profile = useProfile();
  const stats = useTaskStats();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>();
  const [showDone, setShowDone] = useState(false);
  if (!profile) return null;
  const cat = category ?? profile.categories[0];

  const open = stats.filter((t) => !t.completed).sort((a, b) => a.priority - b.priority || a.createdAt - b.createdAt);
  const done = stats.filter((t) => t.completed).sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

  return (
    <Screen title="Tarefas">
      <form
        className="space-y-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!title.trim()) return;
          const t = await addTask({ title: title.trim(), category: cat });
          setTitle('');
          nav(`/tarefas/${t.id}`);
        }}
      >
        <div className="flex gap-2">
          <input className="input" placeholder="O que precisa ser feito?" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Button type="submit" disabled={!title.trim()}>
            +
          </Button>
        </div>
        <Chips options={profile.categories.map((c) => ({ value: c, label: c }))} value={cat} onChange={setCategory} />
      </form>

      <Section title={`Abertas (${open.length})`}>
        {open.length === 0 && <Empty>Nada aberto. Respire.</Empty>}
        {open.map((t) => {
          const f = correctionFactor(stats, t.category).value;
          return (
            <Card key={t.id} onClick={() => nav(`/tarefas/${t.id}`)}>
              <div className="flex items-center gap-2">
                <span className="flex-1">{t.title}</span>
                {isStuck(t) && <Badge tone="amber">travada</Badge>}
                {t.priority === 1 && <Badge tone="brasa">alta</Badge>}
              </div>
              <div className="text-xs text-stone-500 mt-1 flex gap-3">
                <span>{t.category}</span>
                {t.predictedMin !== undefined && <span>~{minutes(correctedMinutes(t.predictedMin, f))}</span>}
                {t.actualMin > 0 && <span>{minutes(t.actualMin)} feitos</span>}
                {t.steps.length > 0 && (
                  <span>
                    {t.steps.filter((s) => s.done).length}/{t.steps.length} passos
                  </span>
                )}
              </div>
            </Card>
          );
        })}
      </Section>

      {done.length > 0 && (
        <Section
          title={`Concluídas (${done.length})`}
          action={
            <button className="text-sm text-stone-400" onClick={() => setShowDone(!showDone)}>
              {showDone ? 'esconder' : 'mostrar'}
            </button>
          }
        >
          {showDone &&
            done.slice(0, 50).map((t) => (
              <Card key={t.id} onClick={() => nav(`/tarefas/${t.id}`)} className="flex items-center gap-2">
                <span className="text-emerald-400">✓</span>
                <span className="flex-1 text-stone-400">{t.title}</span>
                {isProof(t) && <Badge tone="green">prova</Badge>}
              </Card>
            ))}
        </Section>
      )}
    </Screen>
  );
}
