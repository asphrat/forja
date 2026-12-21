import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Empty, Screen, Section, Toggle } from '../components/ui';
import { acceptProposal, frozenFn, isOnVacation, releaseNextStep, saveHabit, setVacation, todayKey } from '../db/actions';
import { db, type Habit } from '../db/schema';
import { habitStrength } from '../engine/habitState';
import { STATE_LABEL, pct } from '../lib/format';
import { useProfile } from '../lib/hooks';

const STATE_TONE = { proposto: 'sky', minimo: 'amber', crescendo: 'brasa', automatico: 'green', recuperacao: 'stone' } as const;

export default function Routines() {
  const nav = useNavigate();
  const profile = useProfile();
  const today = todayKey();
  const data = useLiveQuery(async () => {
    const [routines, habits, logs, progress, journeys] = await Promise.all([
      db.routines.toArray(),
      db.habits.orderBy('id').toArray(),
      db.habitLogs.toArray(),
      db.journeyProgress.toArray(),
      db.journeys.toArray(),
    ]);
    return { routines, habits, logs, progress, journeys };
  });
  if (!profile || !data) return null;

  const order = { manha: 0, tarde: 1, noite: 2 };
  const routines = [...data.routines].sort((a, b) => order[a.period] - order[b.period]);
  const frozen = frozenFn(profile);
  const todayStatus = new Map(data.logs.filter((l) => l.date === today).map((l) => [l.habitId, l.status]));
  const proposals = data.habits.filter((h) => h.state === 'proposto');
  const active = data.progress.find((p) => !p.completedAt);
  const journey = active && data.journeys.find((j) => j.id === active.journeyId);

  const row = (h: Habit) => {
    const strength = habitStrength(data.logs.filter((l) => l.habitId === h.id), h.createdOn, today, frozen);
    const st = todayStatus.get(h.id);
    return (
      <Card key={h.id} onClick={() => nav(`/habitos/${h.id}`)} className="flex items-center gap-3">
        <button
          aria-label="Favorito"
          className={h.favorite ? 'text-amber-400' : 'text-stone-600'}
          onClick={(e) => {
            e.stopPropagation();
            void saveHabit({ ...h, favorite: !h.favorite });
          }}
        >
          ★
        </button>
        <div className="flex-1 min-w-0">
          <div className="truncate">{h.name}</div>
          <div className="text-xs text-stone-500 truncate">{h.anchor}</div>
        </div>
        <div className="text-right space-y-1">
          <Badge tone={STATE_TONE[h.state]}>{STATE_LABEL[h.state]}</Badge>
          <div className="text-xs text-stone-500">
            {st === 'feito' || st === 'minimo' ? '✓ hoje · ' : ''}força {pct(strength)}
          </div>
        </div>
      </Card>
    );
  };

  return (
    <Screen title="Rotinas">
      <Card>
        <Toggle
          checked={isOnVacation(profile)}
          onChange={(v) => setVacation(v)}
          label={
            <span>
              Modo férias/plantão
              <span className="block text-xs text-stone-500">Congela os hábitos sem perder progresso</span>
            </span>
          }
        />
      </Card>

      {journey && active && (
        <Card className="mt-3">
          <div className="text-xs text-stone-400">Jornada</div>
          <div className="font-semibold">{journey.title}</div>
          <div className="text-sm text-stone-400">
            Etapa {active.currentStep} de {journey.steps.length}
          </div>
          {proposals.length === 0 && active.currentStep < journey.steps.length && (
            <Button
              variant="ghost"
              className="mt-2 -ml-4 text-sm"
              onClick={async () => {
                if (confirm('Liberar a próxima etapa antes do hábito atual ficar automático?'))
                  await releaseNextStep(journey.id, true);
              }}
            >
              Liberar próxima etapa agora
            </Button>
          )}
        </Card>
      )}

      {proposals.length > 0 && (
        <Section title="Propostas">
          {proposals.map((h) => (
            <Card key={h.id}>
              <div className="font-medium">{h.name}</div>
              {h.why && <p className="text-sm text-stone-400 mt-1">{h.why}</p>}
              <p className="text-sm mt-1">
                Versão mínima: <span className="text-stone-300">{h.minimal}</span>
              </p>
              <div className="flex gap-2 mt-3">
                <Button
                  onClick={async () => {
                    if ((await acceptProposal(h.id)) === 'rotina_ocupada') {
                      if (confirm('Essa rotina já tem um hábito em construção. Começar mesmo assim?'))
                        await acceptProposal(h.id, true);
                    }
                  }}
                >
                  Começar agora
                </Button>
                <Button variant="ghost" onClick={() => nav(`/habitos/${h.id}`)}>
                  Editar
                </Button>
              </div>
            </Card>
          ))}
        </Section>
      )}

      {routines.map((r) => {
        const hs = data.habits
          .filter((h) => h.routineId === r.id && h.state !== 'proposto')
          .sort((a, b) => Number(b.favorite) - Number(a.favorite) || a.order - b.order);
        return (
          <Section
            key={r.id}
            title={`${r.name} · ${r.time}`}
            action={
              hs.length > 0 && (
                <button className="text-brasa-400 text-sm" onClick={() => nav(`/rotinas/${r.id}/player`)}>
                  ▶ Iniciar
                </button>
              )
            }
          >
            {hs.length === 0 && <Empty>Nenhum hábito nesta rotina.</Empty>}
            {hs.map(row)}
            <button className="text-sm text-stone-400 py-1" onClick={() => nav(`/habitos/novo?rotina=${r.id}`)}>
              + Novo hábito
            </button>
          </Section>
        );
      })}
    </Screen>
  );
}
