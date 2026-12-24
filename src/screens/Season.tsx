import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { ForgedPiece, stageLabel } from '../components/ForgedPiece';
import { Badge, Button, Card, Screen, Section } from '../components/ui';
import { db } from '../db/schema';
import { config } from '../engine/config';
import { addDays } from '../engine/dates';
import { dayCompletion, milestonesReached, RANK_COLOR } from '../engine/game';
import { useGame } from '../lib/game';
import { STATE_LABEL } from '../lib/format';

export default function Season() {
  const nav = useNavigate();
  const g = useGame();
  const journeyId = g?.current?.season.journeyId;
  const plan = useLiveQuery(async () => {
    if (!journeyId) return null;
    const [journey, habits] = await Promise.all([db.journeys.get(journeyId), db.habits.filter((h) => h.journeyId === journeyId).toArray()]);
    return { journey, habits };
  }, [journeyId]);
  if (!g) return null;

  if (!g.current) {
    return (
      <Screen title="Têmpera" back>
        <Card>
          <p>Nenhuma Têmpera em andamento.</p>
          <Button className="mt-3" onClick={() => nav('/tempera/nova')}>
            Começar uma Têmpera
          </Button>
        </Card>
        <PastSeasons />
      </Screen>
    );
  }

  const c = g.current;
  const days = config.game.seasonDays;
  const dayShown = Math.min(c.day, days);
  const milestones = milestonesReached(g.input, c.season.startDate, g.today);
  const ranks = config.game.ranks;

  return (
    <Screen title={`Têmpera ${c.season.number}`} back>
      <Card className="text-center">
        <div className="flex justify-center">
          <ForgedPiece stage={c.stage} rank={c.rank.id} size={200} />
        </div>
        <div className="text-lg font-semibold">{stageLabel(c.stage)}</div>
        <div className="text-sm text-stone-400">
          Dia {dayShown} de {days} · {days - dayShown} restantes
        </div>
        {c.over && (
          <Button className="mt-4" onClick={() => nav(`/tempera/${c.season.id}`)}>
            Têmpera concluída: ver resumo
          </Button>
        )}
      </Card>

      <Section title="Rank da temporada">
        <Card>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold" style={{ color: RANK_COLOR[c.rank.id] }}>
              {c.rank.label}
            </span>
            <span className="text-stone-400 tabular-nums">{c.score ?? '—'} pontos</span>
          </div>
          <div className="relative h-3 mt-3 rounded-full overflow-hidden flex">
            {ranks.map((r, i) => (
              <div
                key={r.id}
                style={{ width: `${(ranks[i + 1]?.min ?? 100) - r.min}%`, background: RANK_COLOR[r.id], opacity: r.id === c.rank.id ? 1 : 0.35 }}
                className="h-full border-r-2 border-stone-800 last:border-r-0"
              />
            ))}
          </div>
          <div className="relative h-4">
            {c.score !== null && <div className="absolute -translate-x-1/2 text-xs" style={{ left: `${c.score}%` }}>▲</div>}
          </div>
          <div className="relative h-4 text-[10px] text-stone-500">
            {ranks.map((r, i) => {
              const mid = (r.min + (ranks[i + 1]?.min ?? 100)) / 2;
              return (
                <span key={r.id} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${mid}%` }}>
                  {r.label}
                </span>
              );
            })}
          </div>
          <p className="text-sm text-stone-400 mt-3">
            Pontos = média das missões feitas por dia na temporada.
            {c.nextRank && c.score !== null && ` Faltam ${c.nextRank.min - c.score} para ${c.nextRank.label}.`}
          </p>
        </Card>
      </Section>

      <Section title="Os 66 dias">
        <Card>
          <div className="grid grid-cols-11 gap-1.5">
            {Array.from({ length: days }, (_, i) => {
              const d = addDays(c.season.startDate, i);
              const future = d > g.today;
              const frozen = g.input.frozen(d);
              const r = future || frozen ? null : dayCompletion(g.input, d);
              const milestone = config.game.milestones[i + 1] !== undefined;
              let bg = '#292524';
              if (frozen) bg = '#1e3a4a';
              else if (r !== null && r > 0) bg = `rgba(234, 88, 12, ${0.3 + 0.7 * r})`;
              return (
                <div
                  key={i}
                  title={`Dia ${i + 1}`}
                  className={`aspect-square rounded-[4px] ${future ? 'border border-stone-700' : ''} ${milestone ? 'ring-1 ring-amber-400/70' : ''} ${d === g.today ? 'outline outline-2 outline-stone-200' : ''}`}
                  style={{ background: future ? 'transparent' : bg }}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-stone-500 mt-3">
            <span>
              <span className="inline-block w-2.5 h-2.5 rounded-sm align-middle mr-1" style={{ background: '#ea580c' }} />
              missões feitas
            </span>
            <span>
              <span className="inline-block w-2.5 h-2.5 rounded-sm align-middle mr-1 bg-stone-800" />
              nenhuma
            </span>
            <span>
              <span className="inline-block w-2.5 h-2.5 rounded-sm align-middle mr-1" style={{ background: '#1e3a4a' }} />
              férias
            </span>
            <span>
              <span className="inline-block w-2.5 h-2.5 rounded-sm align-middle mr-1 ring-1 ring-amber-400" />
              marco
            </span>
          </div>
        </Card>
      </Section>

      <Section title="Marcos">
        <Card className="space-y-2">
          {Object.entries(config.game.milestones).map(([day, xp]) => {
            const m = milestones.find((x) => x.day === Number(day));
            return (
              <div key={day} className="flex items-center justify-between text-sm">
                <span>Dia {day}</span>
                {m ? (
                  m.earned ? <Badge tone="green">+{xp} XP</Badge> : <Badge>sem bônus</Badge>
                ) : (
                  <span className="text-stone-500">+{xp} XP</span>
                )}
              </div>
            );
          })}
          <p className="text-xs text-stone-500">O bônus vem quando pelo menos metade dos dias até o marco tiveram alguma missão feita.</p>
        </Card>
      </Section>

      {plan?.journey && (
        <Section title={c.season.mode === 'areas' ? 'Plano pelas áreas' : `Jornada: ${plan.journey.title}`}>
          {plan.journey.steps.map((st) => {
            const h = plan.habits.find((x) => x.journeyStep === st.order);
            return (
              <Card key={st.order} className="flex items-center gap-3 py-3">
                <span className="text-stone-500 tabular-nums w-5">{st.order}</span>
                <span className={`flex-1 ${h ? '' : 'text-stone-500'}`}>{st.habit.name}</span>
                {h ? <Badge tone={h.state === 'automatico' ? 'green' : 'brasa'}>{STATE_LABEL[h.state]}</Badge> : <Badge>bloqueado</Badge>}
              </Card>
            );
          })}
        </Section>
      )}

      <PastSeasons />
    </Screen>
  );
}

function PastSeasons() {
  const nav = useNavigate();
  const past = useLiveQuery(() => db.seasons.filter((s) => !!s.closedAt).toArray(), [], []);
  if (past.length === 0) return null;
  return (
    <Section title="Têmperas anteriores">
      {past
        .sort((a, b) => b.number - a.number)
        .map((s) => (
          <Card key={s.id} onClick={() => nav(`/tempera/${s.id}`)} className="flex justify-between">
            <span>Têmpera {s.number}</span>
            <span style={{ color: RANK_COLOR[(s.finalRank ?? 'ferro') as keyof typeof RANK_COLOR] }}>
              {config.game.ranks.find((r) => r.id === s.finalRank)?.label ?? '—'} · {s.finalScore ?? '—'}
            </span>
          </Card>
        ))}
    </Section>
  );
}
