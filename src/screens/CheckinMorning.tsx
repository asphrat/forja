import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Chips, Screen, Section } from '../components/ui';
import { acceptProposal, addTask, message, saveJournal, todayKey } from '../db/actions';
import { db } from '../db/schema';
import { freshStartReasons } from '../engine/freshStart';
import { correctedMinutes, correctionFactor, dayFit } from '../engine/prediction';
import { minutes } from '../lib/format';
import { useProfile, useTaskStats } from '../lib/hooks';

export default function CheckinMorning() {
  const nav = useNavigate();
  const profile = useProfile();
  const stats = useTaskStats();
  const today = todayKey();
  const journal = useLiveQuery(() => db.journal.get(today), [today]);
  const proposal = useLiveQuery(() => db.habits.where('state').equals('proposto').first());
  const [picked, setPicked] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [mins, setMins] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (journal !== undefined && !loaded) {
      setPicked(journal?.priorities ?? []);
      setLoaded(true);
    }
  }, [journal, loaded]);
  useEffect(() => {
    if (profile && !category) setCategory(profile.categories[0] ?? 'Geral');
  }, [profile, category]);

  if (!profile) return null;
  const open = stats.filter((t) => !t.completed || picked.includes(t.id));
  const pickedTasks = picked.map((id) => stats.find((t) => t.id === id)).filter((t) => !!t);
  const fit = dayFit(pickedTasks, stats);
  const fresh = freshStartReasons(today, profile.birthday).length > 0;

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 3 ? [...p, id] : p));

  const quickAdd = async () => {
    if (!title.trim()) return;
    const n = Number(mins);
    const t = await addTask({ title: title.trim(), category, predictedMin: n > 0 ? n : undefined });
    setTitle('');
    setMins('');
    if (picked.length < 3) setPicked((p) => [...p, t.id]);
  };

  const save = async () => {
    await saveJournal(today, { priorities: picked, morningAt: Date.now() });
    nav('/');
  };

  return (
    <Screen title="Check-in da manhã" back>
      <p className="text-stone-300">{message(profile, 'checkin_manha')}</p>

      <Section title={`Prioridades (${picked.length}/3)`}>
        {open.length === 0 && <p className="text-sm text-stone-500">Sem tarefas abertas. Crie uma abaixo.</p>}
        {open.map((t) => {
          const on = picked.includes(t.id);
          const f = correctionFactor(stats, t.category).value;
          return (
            <Card key={t.id} onClick={() => toggle(t.id)} className={on ? 'border-brasa-500' : ''}>
              <div className="flex items-center gap-3">
                <span className={on ? 'text-brasa-400' : 'text-stone-600'}>{on ? '◉' : '○'}</span>
                <span className="flex-1">{t.title}</span>
                {t.predictedMin !== undefined && (
                  <span className="text-xs text-stone-400">~{minutes(correctedMinutes(t.predictedMin, f))}</span>
                )}
              </div>
            </Card>
          );
        })}
      </Section>

      <Card className="mt-3 space-y-2">
        <input className="input" placeholder="Nova tarefa" value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="flex gap-2">
          <input
            className="input w-28"
            inputMode="numeric"
            placeholder="min"
            value={mins}
            onChange={(e) => setMins(e.target.value.replace(/\D/g, ''))}
          />
          <Button variant="secondary" className="flex-1" onClick={quickAdd} disabled={!title.trim()}>
            Adicionar
          </Button>
        </div>
        <Chips options={profile.categories.map((c) => ({ value: c, label: c }))} value={category} onChange={setCategory} />
      </Card>

      {fit.totalMin > 0 && (
        <Card className={`mt-4 ${fit.fits ? '' : 'border-amber-700 bg-amber-950/30'}`}>
          <p className="text-sm">
            Tempo corrigido das prioridades: <b>{minutes(fit.totalMin)}</b> de {minutes(fit.capacityMin)} de foco no dia.
          </p>
          {!fit.fits && <p className="text-sm mt-1 text-amber-200">{message(profile, 'dia_nao_cabe', { minutos: fit.totalMin })}</p>}
        </Card>
      )}

      {proposal && fresh && (
        <Section title="Proposta do dia">
          <Card>
            <p>{message(profile, 'proposta_recomeco', { habito: proposal.name })}</p>
            {proposal.why && <p className="text-sm text-stone-400 mt-1">{proposal.why}</p>}
            <Button
              className="mt-3"
              variant="secondary"
              onClick={async () => {
                if ((await acceptProposal(proposal.id)) === 'rotina_ocupada')
                  alert('Essa rotina já tem um hábito em construção.');
              }}
            >
              Aceitar
            </Button>
          </Card>
        </Section>
      )}

      <Button block className="mt-6" onClick={save}>
        Salvar plano
      </Button>
    </Screen>
  );
}
