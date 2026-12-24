import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Badge, Button, Chips, Screen, Section } from '../components/ui';
import { acceptProposal, deleteHabit, newHabit, saveHabit } from '../db/actions';
import { db, type Habit } from '../db/schema';
import { AREAS } from '../content/areas';
import type { Area } from '../engine/game';
import type { Period } from '../engine/types';
import { STATE_LABEL } from '../lib/format';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'manha', label: 'Manhã' },
  { value: 'tarde', label: 'Tarde' },
  { value: 'noite', label: 'Noite' },
];

export default function HabitEdit() {
  const { id } = useParams();
  const [qs] = useSearchParams();
  const nav = useNavigate();
  const [h, setH] = useState<Habit | null>(null);
  const isNew = id === 'novo';

  useEffect(() => {
    if (isNew) void newHabit((qs.get('rotina') as Period) ?? 'manha').then(setH);
    else void db.habits.get(id!).then((x) => setH(x ?? null));
  }, [id, isNew, qs]);

  if (!h) return null;
  const set = (p: Partial<Habit>) => setH({ ...h, ...p });
  const field = (k: keyof Habit, label: string, placeholder = '') => (
    <label className="block">
      <span className="label">{label}</span>
      <input className="input" value={String(h[k] ?? '')} placeholder={placeholder} onChange={(e) => set({ [k]: e.target.value })} />
    </label>
  );
  const valid = h.name.trim() && h.anchor.trim() && h.minimal.trim();

  return (
    <Screen title={isNew ? 'Novo hábito' : 'Hábito'} back right={!isNew && <Badge>{STATE_LABEL[h.state]}</Badge>}>
      <div className="space-y-3">
        {field('name', 'Nome', 'Ex.: Leitura')}
        {field('anchor', 'Âncora (depois de…)', 'Ex.: Depois do café')}
        {field('trigger', 'Gatilho (quando/onde)', 'Ex.: Livro em cima da mesa')}
        {field('minimal', 'Versão mínima (2 minutos)', 'Ex.: 1 página')}
        {field('full', 'Versão completa', 'Ex.: 20 minutos')}
        <label className="block">
          <span className="label">Duração (min)</span>
          <input
            className="input"
            inputMode="numeric"
            value={h.durationMin}
            onChange={(e) => set({ durationMin: Number(e.target.value.replace(/\D/g, '')) || 0 })}
          />
        </label>
        <div>
          <span className="label">Rotina</span>
          <Chips options={PERIODS} value={h.routineId as Period} onChange={(routineId) => set({ routineId })} />
        </div>
        <div>
          <span className="label">Área da vida (alimenta um atributo da Ficha)</span>
          <Chips options={AREAS.map((a) => ({ value: a.id, label: a.label }))} value={h.area} onChange={(area: Area) => set({ area })} />
        </div>
        {h.why && (
          <Section title="Por quê">
            <p className="text-sm text-stone-300">{h.why}</p>
          </Section>
        )}
      </div>

      {isNew && <p className="text-xs text-stone-500 mt-4">O hábito entra como Proposto; você começa quando quiser.</p>}

      <div className="space-y-2 mt-6">
        <Button
          block
          disabled={!valid}
          onClick={async () => {
            await saveHabit({ ...h, name: h.name.trim() });
            nav(-1);
          }}
        >
          Salvar
        </Button>
        {h.state === 'proposto' && !isNew && (
          <Button
            block
            variant="secondary"
            onClick={async () => {
              await saveHabit(h);
              if ((await acceptProposal(h.id)) === 'rotina_ocupada' && confirm('Essa rotina já tem um hábito em construção. Começar mesmo assim?'))
                await acceptProposal(h.id, true);
              nav(-1);
            }}
          >
            Começar agora
          </Button>
        )}
        {!isNew && (
          <Button
            block
            variant="danger"
            onClick={async () => {
              if (confirm('Apagar este hábito e o histórico dele?')) {
                await deleteHabit(h.id);
                nav(-1);
              }
            }}
          >
            Apagar
          </Button>
        )}
      </div>
    </Screen>
  );
}
