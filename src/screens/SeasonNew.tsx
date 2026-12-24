import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AREAS } from '../content/areas';
import { Button, Card, Screen, Section } from '../components/ui';
import { startSeason } from '../db/actions';
import { db } from '../db/schema';
import type { Area } from '../engine/game';

const MAX_AREAS = 4;

export default function SeasonNew() {
  const nav = useNavigate();
  const active = useLiveQuery(async () => {
    const open = await db.seasons.filter((s) => !s.closedAt).first();
    const progress = (await db.journeyProgress.toArray()).find((p) => !p.completedAt);
    const journey = progress ? await db.journeys.get(progress.journeyId) : undefined;
    return { open, journey, progress };
  });
  const [mode, setMode] = useState<'jornada' | 'areas' | null>(null);
  const [areas, setAreas] = useState<Area[]>([]);
  if (!active) return null;
  if (active.open) {
    nav('/tempera', { replace: true });
    return null;
  }

  const toggle = (a: Area) =>
    setAreas((x) => (x.includes(a) ? x.filter((y) => y !== a) : x.length < MAX_AREAS ? [...x, a] : x));
  const canStart = mode === 'jornada' || (mode === 'areas' && areas.length > 0);

  return (
    <Screen title="Nova Têmpera" back>
      <Card>
        <p className="text-lg font-semibold">66 dias para forjar uma peça.</p>
        <p className="text-sm text-stone-300 mt-2">
          Em média, um hábito leva uns 66 dias para ficar automático. Cada dia em que você cumpre missões aquece o metal; no fim, a temporada
          ganha um rank de Ferro a Platina, comparado só com você mesmo.
        </p>
      </Card>

      <Section title="Como montar o plano">
        {active.journey && (
          <Card onClick={() => setMode('jornada')} className={mode === 'jornada' ? 'border-brasa-500' : ''}>
            <div className="font-medium">Continuar a Jornada atual</div>
            <div className="text-sm text-stone-400">
              {active.journey.title} · etapa {active.progress?.currentStep} de {active.journey.steps.length}
            </div>
          </Card>
        )}
        <Card onClick={() => setMode('areas')} className={mode === 'areas' ? 'border-brasa-500' : ''}>
          <div className="font-medium">Montar pelas áreas da vida</div>
          <div className="text-sm text-stone-400">Escolha até {MAX_AREAS} áreas; um hábito de cada é liberado por vez.</div>
        </Card>
      </Section>

      {mode === 'areas' && (
        <Section title={`Áreas (${areas.length}/${MAX_AREAS}), na ordem de prioridade`}>
          {AREAS.map((a) => {
            const idx = areas.indexOf(a.id);
            return (
              <Card key={a.id} onClick={() => toggle(a.id)} className={`flex items-center gap-3 ${idx >= 0 ? 'border-brasa-500' : ''}`}>
                <span className="text-xl w-7 text-center text-stone-300">{a.icon}</span>
                <div className="flex-1">
                  <div className="font-medium">{a.label}</div>
                  <div className="text-sm text-stone-400">{a.description}</div>
                </div>
                {idx >= 0 && (
                  <span className="w-7 h-7 rounded-full bg-brasa-500 text-stone-950 font-bold grid place-items-center">{idx + 1}</span>
                )}
              </Card>
            );
          })}
          {areas.length > 0 && (
            <p className="text-xs text-stone-500">
              Primeiro hábito: {AREAS.find((a) => a.id === areas[0])?.habits[0].name}. Os outros chegam como propostas, um de cada vez.
            </p>
          )}
        </Section>
      )}

      <Button
        block
        className="mt-6"
        disabled={!canStart}
        onClick={async () => {
          await startSeason({ mode: mode!, areas: mode === 'areas' ? areas : [] });
          nav(mode === 'areas' ? '/rotinas' : '/tempera', { replace: true });
        }}
      >
        Acender a Têmpera
      </Button>
    </Screen>
  );
}
