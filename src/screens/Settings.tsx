import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListEditor } from '../components/ListEditor';
import { Button, Card, Chips, Screen, Section, Toggle } from '../components/ui';
import { exportAll, importAll, resetAll, updateProfile } from '../db/actions';
import { TONES } from '../engine/coach';
import type { CoachTone } from '../engine/types';
import { useProfile } from '../lib/hooks';

export default function Settings() {
  const nav = useNavigate();
  const profile = useProfile();
  const file = useRef<HTMLInputElement>(null);
  if (!profile) return null;

  const download = async () => {
    const json = JSON.stringify(await exportAll(), null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const name = `forja-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const f = new File([blob], name, { type: 'application/json' });
    // No iPhone, a folha de compartilhamento permite salvar em Arquivos.
    if (navigator.canShare?.({ files: [f] })) {
      await navigator.share({ files: [f], title: 'Backup da Forja' }).catch(() => {});
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const upload = async (f: File) => {
    try {
      const json = JSON.parse(await f.text());
      if (!confirm('Importar substitui todos os dados atuais. Continuar?')) return;
      await importAll(json);
      alert('Backup importado.');
      nav('/');
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Não consegui ler o arquivo.');
    }
  };

  return (
    <Screen title="Ajustes" back>
      <Section title="Perfil">
        <Card className="space-y-3">
          <label className="block">
            <span className="label">Nome</span>
            <input className="input" value={profile.name} onChange={(e) => updateProfile({ name: e.target.value })} />
          </label>
          <label className="block">
            <span className="label">Frase de identidade</span>
            <input className="input" value={profile.identityPhrase} onChange={(e) => updateProfile({ identityPhrase: e.target.value })} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label>
              <span className="label">Acordar</span>
              <input type="time" className="input" value={profile.wakeTime} onChange={(e) => updateProfile({ wakeTime: e.target.value })} />
            </label>
            <label>
              <span className="label">Dormir</span>
              <input type="time" className="input" value={profile.sleepTime} onChange={(e) => updateProfile({ sleepTime: e.target.value })} />
            </label>
          </div>
          <label className="block">
            <span className="label">Aniversário</span>
            <input type="date" className="input" value={profile.birthday ?? ''} onChange={(e) => updateProfile({ birthday: e.target.value || undefined })} />
          </label>
        </Card>
      </Section>

      <Section title="Coach">
        <Card className="space-y-3">
          <Chips options={TONES.map((t) => ({ value: t.id, label: t.label }))} value={profile.tone} onChange={(tone) => updateProfile({ tone: tone as CoachTone })} />
          <Button variant="secondary" block onClick={() => nav('/ajustes/mensagens')}>
            Editar mensagens do coach
          </Button>
        </Card>
      </Section>

      <Section title="Sessões de foco">
        <Card className="space-y-3">
          <label className="block">
            <span className="label">Duração atual (ajustada pelo motor)</span>
            <input
              className="input"
              inputMode="numeric"
              value={profile.sessionDurationMin}
              onChange={(e) => updateProfile({ sessionDurationMin: Number(e.target.value.replace(/\D/g, '')) || 0, lastDurationAdjustAt: Date.now() })}
            />
          </label>
          <label className="block">
            <span className="label">Movimento do ritual (vazio = sem passo de movimento)</span>
            <input className="input" value={profile.ritual.movement} onChange={(e) => updateProfile({ ritual: { ...profile.ritual, movement: e.target.value } })} />
          </label>
          <Toggle
            checked={profile.ritual.environment}
            onChange={(environment) => updateProfile({ ritual: { ...profile.ritual, environment } })}
            label="Checklist de ambiente no ritual"
          />
          <span className="label">Checklist de ambiente</span>
          <ListEditor items={profile.environmentChecklist} onChange={(environmentChecklist) => updateProfile({ environmentChecklist })} placeholder="Novo item" />
          <span className="label">Locais</span>
          <ListEditor items={profile.locations} onChange={(locations) => updateProfile({ locations })} placeholder="Novo local" />
        </Card>
      </Section>

      <Section title="Tarefas">
        <Card>
          <span className="label">Categorias</span>
          <ListEditor items={profile.categories} onChange={(categories) => updateProfile({ categories })} placeholder="Nova categoria" />
        </Card>
      </Section>

      <Section title="Dados (só neste aparelho)">
        <Card className="space-y-2">
          <Button variant="secondary" block onClick={download}>
            Exportar backup (JSON)
          </Button>
          <Button variant="secondary" block onClick={() => file.current?.click()}>
            Importar backup
          </Button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
          <Button
            variant="danger"
            block
            onClick={async () => {
              if (confirm('Apagar todos os dados e recomeçar do zero?') && confirm('Tem certeza? Isso não pode ser desfeito.')) {
                await resetAll();
                nav('/');
              }
            }}
          >
            Apagar tudo
          </Button>
        </Card>
      </Section>
      <p className="text-xs text-stone-600 text-center mt-6">Forja · Fase 1</p>
    </Screen>
  );
}
