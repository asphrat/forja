import { useState } from 'react';
import { JOURNEYS } from '../content';
import { Button, Chips, Screen } from '../components/ui';
import { completeOnboarding, type OnboardingAnswers } from '../db/actions';
import type { Difficulty } from '../db/schema';
import { TONES } from '../engine/coach';
import type { CoachTone } from '../engine/types';

const DIFFICULTIES: { value: Difficulty; label: string }[] = [
  { value: 'comecar', label: 'Começar' },
  { value: 'manter', label: 'Manter' },
  { value: 'terminar', label: 'Terminar' },
];

const APPS = ['Instagram', 'TikTok', 'YouTube', 'X / Twitter', 'WhatsApp', 'Reddit', 'Jogos', 'Notícias'];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [a, setA] = useState<OnboardingAnswers>({
    name: '',
    goal: JOURNEYS[0].id,
    wakeTime: '06:30',
    sleepTime: '23:00',
    distractingApps: [],
    difficulty: 'comecar',
    tone: 'gentil',
    identityPhrase: 'Sou alguém que termina o que começa',
  });
  const [otherApp, setOtherApp] = useState('');
  const set = (p: Partial<OnboardingAnswers>) => setA((x) => ({ ...x, ...p }));
  const toggleApp = (app: string) =>
    set({ distractingApps: a.distractingApps.includes(app) ? a.distractingApps.filter((x) => x !== app) : [...a.distractingApps, app] });

  const steps = [
    {
      title: 'Oi! Como posso te chamar?',
      body: (
        <input className="input" autoFocus value={a.name} onChange={(e) => set({ name: e.target.value })} placeholder="Seu nome" />
      ),
      ok: a.name.trim().length > 0,
    },
    {
      title: '1. Qual é a sua meta principal agora?',
      body: (
        <div className="space-y-2">
          {JOURNEYS.map((j) => (
            <button
              key={j.id}
              onClick={() => set({ goal: j.id })}
              className={`w-full text-left rounded-2xl border p-4 ${a.goal === j.id ? 'border-brasa-500 bg-brasa-500/10' : 'border-stone-700 bg-stone-800/60'}`}
            >
              <div className="font-semibold">{j.title}</div>
              <div className="text-sm text-stone-400">{j.description}</div>
            </button>
          ))}
        </div>
      ),
      ok: true,
    },
    {
      title: '2. Que horas você acorda e dorme?',
      body: (
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className="label">Acordar</span>
            <input type="time" className="input" value={a.wakeTime} onChange={(e) => set({ wakeTime: e.target.value })} />
          </label>
          <label>
            <span className="label">Dormir</span>
            <input type="time" className="input" value={a.sleepTime} onChange={(e) => set({ sleepTime: e.target.value })} />
          </label>
        </div>
      ),
      ok: !!a.wakeTime && !!a.sleepTime,
    },
    {
      title: '3. Quais apps mais te distraem?',
      body: (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {[...APPS, ...a.distractingApps.filter((x) => !APPS.includes(x))].map((app) => (
              <button
                key={app}
                onClick={() => toggleApp(app)}
                className={`rounded-full px-3 py-1.5 text-sm border ${a.distractingApps.includes(app) ? 'bg-brasa-500 text-stone-950 border-brasa-500' : 'border-stone-600'}`}
              >
                {app}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (otherApp.trim()) toggleApp(otherApp.trim());
              setOtherApp('');
            }}
          >
            <input className="input" value={otherApp} onChange={(e) => setOtherApp(e.target.value)} placeholder="Outro app" />
            <Button variant="secondary" type="submit">+</Button>
          </form>
          <p className="text-xs text-stone-500">Usados na Fase 2, no escudo de atenção.</p>
        </div>
      ),
      ok: true,
    },
    {
      title: '4. Onde você mais trava?',
      body: (
        <div className="space-y-3">
          <Chips options={DIFFICULTIES} value={a.difficulty} onChange={(difficulty) => set({ difficulty })} />
          <p className="text-sm text-stone-400">
            {a.difficulty === 'comecar' && 'Vamos usar sessões mais curtas e o botão "só 2 minutos".'}
            {a.difficulty === 'manter' && 'Vamos medir consistência em vez de sequência perfeita.'}
            {a.difficulty === 'terminar' && 'Vamos quebrar tarefas e contar provas de que você termina.'}
          </p>
        </div>
      ),
      ok: true,
    },
    {
      title: '5. Como o coach deve falar com você?',
      body: (
        <div className="space-y-2">
          {TONES.map((t) => (
            <button
              key={t.id}
              onClick={() => set({ tone: t.id as CoachTone })}
              className={`w-full text-left rounded-2xl border p-4 ${a.tone === t.id ? 'border-brasa-500 bg-brasa-500/10' : 'border-stone-700 bg-stone-800/60'}`}
            >
              <div className="font-semibold">{t.label}</div>
              <div className="text-sm text-stone-400">{t.sample}</div>
            </button>
          ))}
        </div>
      ),
      ok: true,
    },
    {
      title: 'Quem você quer provar que é?',
      body: (
        <div className="space-y-4">
          <div>
            <span className="label">Frase de identidade</span>
            <input className="input" value={a.identityPhrase} onChange={(e) => set({ identityPhrase: e.target.value })} />
            <p className="text-xs text-stone-500 mt-1">Cada tarefa concluída vira uma prova dessa frase.</p>
          </div>
          <div>
            <span className="label">Aniversário (opcional, é um dia de recomeço)</span>
            <input type="date" className="input" value={a.birthday ?? ''} onChange={(e) => set({ birthday: e.target.value || undefined })} />
          </div>
        </div>
      ),
      ok: a.identityPhrase.trim().length > 0,
    },
  ];

  const s = steps[step];
  const last = step === steps.length - 1;
  return (
    <Screen>
      <div className="flex gap-1 mb-8 mt-2">
        {steps.map((_, i) => (
          <div key={i} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-brasa-500' : 'bg-stone-700'}`} />
        ))}
      </div>
      {step === 0 && <div className="text-5xl mb-4">🔥</div>}
      <h1 className="text-2xl font-semibold mb-6">{s.title}</h1>
      {s.body}
      <div className="fixed bottom-0 inset-x-0 p-4 pb-safe bg-stone-900">
        <div className="mx-auto max-w-md flex gap-2">
          {step > 0 && (
            <Button variant="secondary" onClick={() => setStep(step - 1)}>
              Voltar
            </Button>
          )}
          <Button
            block
            disabled={!s.ok}
            onClick={() => (last ? completeOnboarding({ ...a, name: a.name.trim() }) : setStep(step + 1))}
          >
            {last ? 'Acender a forja' : 'Continuar'}
          </Button>
        </div>
      </div>
    </Screen>
  );
}
