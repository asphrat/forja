import { useState } from 'react';
import { MESSAGES } from '../content';
import { Button, Card, Screen } from '../components/ui';
import { updateProfile } from '../db/actions';
import { hasGuilt, type MessageKey } from '../engine/coach';
import { useProfile } from '../lib/hooks';

const LABELS: Record<MessageKey, string> = {
  boas_vindas: 'Boas-vindas',
  inicio_vazio: 'Início sem pendências',
  habito_aceito: 'Hábito começou',
  habito_consistente: 'Hábito ficou consistente',
  habito_automatizado: 'Hábito automatizado',
  habito_recuperacao: 'Entrou em recuperação',
  habito_recuperado: 'Saiu da recuperação',
  proposta_recomeco: 'Proposta em dia de recomeço',
  sessao_aumentou: 'Sessão ficou mais longa',
  sessao_reduziu: 'Sessão ficou mais curta',
  sessao_concluida: 'Sessão concluída',
  sessao_abandonada: 'Sessão encerrada antes',
  tarefa_travada: 'Tarefa travada',
  tarefa_grande: 'Tarefa grande',
  dia_nao_cabe: 'Prioridades não cabem no dia',
  checkin_manha: 'Check-in da manhã',
  checkin_noite: 'Check-in da noite',
  ambiente_novo_item: 'Novo item no checklist',
  ferias: 'Modo férias',
};

export default function Messages() {
  const profile = useProfile();
  const [open, setOpen] = useState<MessageKey | null>(null);
  const [draft, setDraft] = useState('');
  if (!profile) return null;
  const tone = profile.tone;
  const custom = profile.customMessages[tone] ?? {};
  const current = (k: MessageKey) => custom[k] ?? MESSAGES[tone][k];

  const save = async (k: MessageKey, lines: string[] | null) => {
    const next = { ...custom };
    if (lines) next[k] = lines;
    else delete next[k];
    await updateProfile({ customMessages: { ...profile.customMessages, [tone]: next } });
    setOpen(null);
  };

  const lines = draft.split('\n').map((l) => l.trim()).filter(Boolean);
  const guilty = lines.filter(hasGuilt);

  return (
    <Screen title="Mensagens do coach" back>
      <p className="text-sm text-stone-400 mb-4">
        Tom atual: <b>{tone}</b>. Uma mensagem por linha; o coach sorteia uma. Variáveis entre chaves, como {'{habito}'}, são preenchidas.
      </p>
      <div className="space-y-2">
        {(Object.keys(LABELS) as MessageKey[]).map((k) => (
          <Card key={k}>
            <button
              className="w-full text-left"
              onClick={() => {
                setOpen(open === k ? null : k);
                setDraft(current(k).join('\n'));
              }}
            >
              <div className="flex justify-between">
                <span className="font-medium">{LABELS[k]}</span>
                {custom[k] && <span className="text-xs text-brasa-400">editada</span>}
              </div>
              {open !== k && <p className="text-sm text-stone-400 truncate">{current(k)[0]}</p>}
            </button>
            {open === k && (
              <div className="mt-3 space-y-2">
                <textarea className="input" rows={5} value={draft} onChange={(e) => setDraft(e.target.value)} />
                {guilty.length > 0 && <p className="text-xs text-amber-300">Atenção: soa como culpa. O coach da Forja não culpa.</p>}
                <div className="flex gap-2">
                  <Button disabled={lines.length === 0} onClick={() => save(k, lines)}>
                    Salvar
                  </Button>
                  {custom[k] && (
                    <Button variant="ghost" onClick={() => save(k, null)}>
                      Restaurar padrão
                    </Button>
                  )}
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>
    </Screen>
  );
}
