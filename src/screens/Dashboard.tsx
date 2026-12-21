import { useLiveQuery } from 'dexie-react-hooks';
import { Columns, MeterRow, PredictionScatter } from '../components/charts';
import { Card, Empty, Screen, Section } from '../components/ui';
import { frozenFn, todayKey } from '../db/actions';
import { db } from '../db/schema';
import { BANDS, bestBands, bestLocations, ritualEffect } from '../engine/bestTimes';
import { addDays, fromDateKey, toDateKey } from '../engine/dates';
import { focusMinutes, focusScore } from '../engine/focusScore';
import { habitStrength } from '../engine/habitState';
import { boredomHistory, completionRate, correctionFactor, meanBoredomError, proofCount } from '../engine/prediction';
import { STATE_LABEL, minutes, num1, pct } from '../lib/format';
import { useProfile, useTaskStats } from '../lib/hooks';

const WEEKDAY = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <Card className="text-center px-2">
      <div className="text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-xs text-stone-400 mt-0.5">{label}</div>
    </Card>
  );
}

export default function Dashboard() {
  const profile = useProfile();
  const stats = useTaskStats();
  const today = todayKey();
  const data = useLiveQuery(async () => {
    const [sessions, habits, logs] = await Promise.all([
      db.focusSessions.toArray(),
      db.habits.toArray(),
      db.habitLogs.toArray(),
    ]);
    return { sessions: sessions.filter((s) => s.endedAt), habits, logs };
  });
  if (!profile || !data) return null;

  const { sessions } = data;
  const dayOf = (ms: number) => toDateKey(new Date(ms));
  const todaySessions = sessions.filter((s) => dayOf(s.startedAt) === today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const week = days.map((d) => {
    const m = focusMinutes(sessions.filter((s) => dayOf(s.startedAt) === d));
    return { label: WEEKDAY[fromDateKey(d).getDay()], value: m, display: minutes(m) };
  });
  const weekMin = week.reduce((a, d) => a + d.value, 0);
  const weekSessions = sessions.filter((s) => dayOf(s.startedAt) >= days[0]);
  const rated = sessions.filter((s) => !s.quickStart);

  const err = meanBoredomError(stats);
  const history = boredomHistory(stats);
  const factor = correctionFactor(stats);
  const rate = completionRate(stats, Date.now());
  const bands = bestBands(rated);
  const locs = bestLocations(rated);
  const ritual = ritualEffect(rated);
  const frozen = frozenFn(profile);
  const habits = data.habits.filter((h) => h.state !== 'proposto');
  const urges = weekSessions.reduce((a, s) => a + s.distractionUrges, 0);

  return (
    <Screen title="Painel">
      <div className="grid grid-cols-3 gap-2">
        <Stat value={focusScore(todaySessions)?.toString() ?? '—'} label="Focus Score hoje" />
        <Stat value={minutes(focusMinutes(todaySessions))} label="foco hoje" />
        <Stat value={String(proofCount(stats))} label="provas" />
      </div>
      <p className="text-xs text-stone-500 mt-2">
        Focus Score = sessões concluídas ÷ (concluídas + abandonadas). Na Fase 2 entra o tempo nos apps de distração.
      </p>

      <Section title={`Foco nos últimos 7 dias · ${minutes(weekMin)}`}>
        <Card>
          <Columns data={week} unit="minutos de foco por dia" />
          <div className="flex justify-between text-xs text-stone-400 mt-2">
            <span>Focus Score da semana: {focusScore(weekSessions) ?? '—'}</span>
            <span>Vontades de distração: {urges}</span>
          </div>
        </Card>
      </Section>

      <Section title="Força dos hábitos (21 dias)">
        <Card className="space-y-3">
          {habits.length === 0 && <Empty>Sem hábitos ativos.</Empty>}
          {habits.map((h) => (
            <MeterRow
              key={h.id}
              label={h.name}
              value={habitStrength(data.logs.filter((l) => l.habitId === h.id), h.createdOn, today, frozen)}
              sub={STATE_LABEL[h.state]}
            />
          ))}
        </Card>
      </Section>

      <Section title="Previsão vs. realidade">
        <Card>
          {history.length === 0 ? (
            <Empty>Preveja e conclua tarefas para ver o gráfico.</Empty>
          ) : (
            <>
              <p className="text-sm mb-2">
                {err === null || Math.abs(err) < 0.05
                  ? 'Suas previsões de chatice estão certeiras.'
                  : err > 0
                    ? `Você prevê, em média, ${num1(err)} pontos de chatice a mais do que sente.`
                    : `Você prevê, em média, ${num1(-err)} pontos de chatice a menos do que sente.`}
              </p>
              <PredictionScatter points={history} />
              <details className="text-xs text-stone-400 mt-2">
                <summary>Ver tabela</summary>
                <table className="w-full mt-1">
                  <thead>
                    <tr className="text-left">
                      <th className="font-normal">Tarefa</th>
                      <th className="font-normal">Prevista</th>
                      <th className="font-normal">Real</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((p) => (
                      <tr key={p.id}>
                        <td className="truncate max-w-40">{stats.find((t) => t.id === p.id)?.title}</td>
                        <td>{p.predicted}</td>
                        <td>{p.actual}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          )}
        </Card>
        <div className="grid grid-cols-2 gap-2">
          <Stat value={`${factor.value.toFixed(2).replace('.', ',')}×`} label={`fator de tempo (${factor.basedOn} tarefas)`} />
          <Stat value={pct(rate)} label="conclusão em 30 dias" />
        </div>
      </Section>

      <Section title="Quando e onde você rende mais">
        <Card className="space-y-2 text-sm">
          {bands.length === 0 && locs.length === 0 && ritual === null && (
            <p className="text-stone-500">Avalie pelo menos 3 sessões por horário ou local para aparecer aqui.</p>
          )}
          {bands.map((b) => (
            <div key={b.key} className="flex justify-between">
              <span>{BANDS.find((x) => x.id === b.key)?.label}</span>
              <span className="text-stone-400 tabular-nums">
                nota {num1(b.avgRating)} · {b.count} sessões
              </span>
            </div>
          ))}
          {locs.map((l) => (
            <div key={l.key} className="flex justify-between">
              <span>{l.key}</span>
              <span className="text-stone-400 tabular-nums">
                nota {num1(l.avgRating)} · {l.count} sessões
              </span>
            </div>
          ))}
          {ritual !== null && (
            <p className="pt-2 border-t border-stone-700">
              {ritual >= 0
                ? `Com o ritual, suas sessões rendem ${num1(ritual)} ponto a mais.`
                : `Com o ritual, suas sessões rendem ${num1(-ritual)} ponto a menos.`}
            </p>
          )}
        </Card>
      </Section>
    </Screen>
  );
}
