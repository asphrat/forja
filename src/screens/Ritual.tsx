import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ENVIRONMENT_POOL } from '../content';
import { Button, Card, Chips, Screen, Section } from '../components/ui';
import { message, startSession, updateProfile } from '../db/actions';
import { db } from '../db/schema';
import { bestBands, bestLocations, BANDS } from '../engine/bestTimes';
import { config } from '../engine/config';
import { shouldSuggestEnvironmentItem } from '../engine/environment';
import type { SessionLevel } from '../engine/types';
import { LEVEL_LABEL } from '../lib/format';
import { useProfile, useTaskStats } from '../lib/hooks';
import { useSessionDraft } from '../store/sessionDraft';

const LEVELS: { value: SessionLevel; label: string }[] = (['leve', 'firme', 'total'] as const).map((v) => ({ value: v, label: LEVEL_LABEL[v] }));
const LEVEL_HELP = {
  leve: 'Pode encerrar quando quiser.',
  firme: 'Encerrar antes exige esperar 30 s e dizer o motivo.',
  total: 'Sem botão de encerrar até o tempo acabar.',
};

export default function Ritual() {
  const nav = useNavigate();
  const profile = useProfile();
  const stats = useTaskStats();
  const { draft, setDraft, patch } = useSessionDraft();
  const sessions = useLiveQuery(() => db.focusSessions.toArray(), [], []);
  const [moved, setMoved] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);

  useEffect(() => {
    if (profile && !draft) setDraft({ goal: '', plannedMin: profile.sessionDurationMin, level: 'leve' });
  }, [profile, draft, setDraft]);

  if (!profile || !draft) return null;
  const task = draft.taskId ? stats.find((t) => t.id === draft.taskId) : undefined;
  const { ritual, environmentChecklist: list } = profile;
  const rated = sessions.filter((s) => !s.quickStart);
  const topBand = bestBands(rated)[0];
  const topLoc = bestLocations(rated)[0];
  const suggestItem =
    ritual.environment && shouldSuggestEnvironmentItem(rated, Date.now())
      ? ENVIRONMENT_POOL.find((x) => !list.includes(x))
      : undefined;

  const ritualDone = (!ritual.movement || moved) && (!ritual.environment || list.every((x) => checked.includes(x)));
  const canStart = draft.goal.trim().length > 0 && draft.plannedMin > 0;

  const start = async () => {
    const id = await startSession({
      taskId: draft.taskId,
      goal: draft.goal.trim(),
      level: draft.level,
      plannedMin: draft.plannedMin,
      location: draft.location,
      ritualDone,
      environmentChecked: ritual.environment ? checked : [],
      environmentTotal: ritual.environment ? list.length : 0,
    });
    setDraft(null);
    nav(`/sessao/${id}`, { replace: true });
  };

  return (
    <Screen title="Ritual de início" back>
      {task && <p className="text-stone-400 -mt-2 mb-2 truncate">{task.title}</p>}

      {ritual.movement && (
        <Section title="1. Movimento">
          <Card onClick={() => setMoved(!moved)} className={`flex items-center gap-3 ${moved ? 'border-emerald-700' : ''}`}>
            <span className={moved ? 'text-emerald-400' : 'text-stone-500'}>{moved ? '●' : '○'}</span>
            <span>{ritual.movement}</span>
          </Card>
        </Section>
      )}

      {ritual.environment && (
        <Section title="2. Ambiente">
          {list.map((item) => {
            const on = checked.includes(item);
            return (
              <Card
                key={item}
                onClick={() => setChecked(on ? checked.filter((x) => x !== item) : [...checked, item])}
                className={`flex items-center gap-3 py-3 ${on ? 'border-emerald-700' : ''}`}
              >
                <span className={on ? 'text-emerald-400' : 'text-stone-500'}>{on ? '☑' : '☐'}</span>
                <span>{item}</span>
              </Card>
            );
          })}
          {suggestItem && (
            <Card className="border-sky-800 bg-sky-950/30 text-sm">
              <p>{message(profile, 'ambiente_novo_item', { item: suggestItem })}</p>
              <Button variant="secondary" className="mt-2 py-2 text-sm" onClick={() => updateProfile({ environmentChecklist: [...list, suggestItem] })}>
                Acrescentar
              </Button>
            </Card>
          )}
        </Section>
      )}

      <Section title={`${ritual.movement ? (ritual.environment ? 3 : 2) : ritual.environment ? 2 : 1}. Intenção`}>
        <input className="input" placeholder="Objetivo desta sessão" value={draft.goal} onChange={(e) => patch({ goal: e.target.value })} />
      </Section>

      <Section title="Local">
        <Chips options={profile.locations.map((l) => ({ value: l, label: l }))} value={draft.location} onChange={(location) => patch({ location })} />
        {(topLoc || topBand) && (
          <p className="text-xs text-sky-300">
            Suas sessões rendem mais
            {topLoc && ` em ${topLoc.key}`}
            {topBand && ` das ${BANDS.find((b) => b.id === topBand.key)?.label}`}.
          </p>
        )}
      </Section>

      <Section title="Duração e nível">
        <div className="flex items-center gap-3">
          <Button variant="secondary" className="px-4" onClick={() => patch({ plannedMin: Math.max(config.session.minDurationMin, draft.plannedMin - 5) })}>
            −
          </Button>
          <div className="flex-1 text-center text-2xl font-semibold tabular-nums">{draft.plannedMin} min</div>
          <Button variant="secondary" className="px-4" onClick={() => patch({ plannedMin: Math.min(config.session.maxDurationMin, draft.plannedMin + 5) })}>
            +
          </Button>
        </div>
        <Chips options={LEVELS} value={draft.level} onChange={(level) => patch({ level })} />
        <p className="text-xs text-stone-500">{LEVEL_HELP[draft.level]}</p>
      </Section>

      <Button block className="mt-6" disabled={!canStart} onClick={start}>
        {ritualDone ? 'Começar' : 'Começar sem completar o ritual'}
      </Button>
    </Screen>
  );
}
