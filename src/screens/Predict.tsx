import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Screen } from '../components/ui';
import { updateTask } from '../db/actions';
import { boredomFeedback, correctedMinutes, correctionFactor } from '../engine/prediction';
import { minutes } from '../lib/format';
import { useTaskStats } from '../lib/hooks';

/** Tela de previsão: no máximo 2 toques e 1 número digitado. */
export default function Predict() {
  const { id } = useParams();
  const nav = useNavigate();
  const stats = useTaskStats();
  const [boredom, setBoredom] = useState(5);
  const [mins, setMins] = useState('');
  const [useCorrected, setUseCorrected] = useState(false);
  const t = stats.find((x) => x.id === id);
  if (!t) return null;

  const n = Number(mins);
  const factor = correctionFactor(stats, t.category);
  const corrected = n > 0 ? correctedMinutes(n, factor.value) : 0;
  const feedback = boredomFeedback(stats, t.category, boredom);
  const showCorrection = n > 0 && factor.basedOn > 0 && corrected !== n;

  const go = async (skip: boolean) => {
    if (skip) await updateTask(t.id, { predictionSkipped: true });
    else await updateTask(t.id, { predictedBoredom: boredom, predictedMin: useCorrected ? corrected : n, predictionSkipped: false });
    nav('/sessao/ritual', { replace: true });
  };

  return (
    <Screen title="Antes de começar" back>
      <p className="text-stone-400 truncate">{t.title}</p>

      <div className="mt-6">
        <div className="flex justify-between items-baseline">
          <span className="font-medium">Quão chata vai ser?</span>
          <span className="text-3xl font-bold text-brasa-400 tabular-nums">{boredom}</span>
        </div>
        <input type="range" min={1} max={10} value={boredom} onChange={(e) => setBoredom(Number(e.target.value))} className="w-full mt-2 h-8" />
        <div className="flex justify-between text-xs text-stone-500">
          <span>tranquila</span>
          <span>muito chata</span>
        </div>
        {feedback && (
          <p className="text-sm text-sky-300 mt-2">
            Tarefas de {t.category} que você previu como {boredom} costumam terminar em {String(feedback.expected).replace('.', ',')}, em média.
          </p>
        )}
      </div>

      <div className="mt-8">
        <label className="font-medium" htmlFor="mins">
          Quantos minutos vai levar?
        </label>
        <input
          id="mins"
          className="input mt-2 text-2xl text-center"
          inputMode="numeric"
          placeholder="min"
          value={mins}
          onChange={(e) => {
            setMins(e.target.value.replace(/\D/g, ''));
            setUseCorrected(false);
          }}
        />
        {showCorrection && (
          <div className="mt-3 rounded-xl bg-stone-800 p-3 text-sm">
            Você estimou {minutes(n)}. Pelo seu histórico ({factor.value.toFixed(1).replace('.', ',')}×), conte com uns{' '}
            <b>{minutes(corrected)}</b>.
            <Button variant={useCorrected ? 'primary' : 'secondary'} className="w-full mt-2 py-2 text-sm" onClick={() => setUseCorrected(!useCorrected)}>
              {useCorrected ? '✓ Usando o tempo corrigido' : 'Usar o tempo corrigido'}
            </Button>
          </div>
        )}
      </div>

      <div className="fixed bottom-0 inset-x-0 p-4 pb-safe bg-stone-900">
        <div className="mx-auto max-w-md flex gap-2">
          <Button variant="ghost" onClick={() => go(true)}>
            Pular
          </Button>
          <Button block disabled={!(n > 0)} onClick={() => go(false)}>
            Continuar
          </Button>
        </div>
      </div>
    </Screen>
  );
}
