import { useNavigate } from 'react-router-dom';
import { ForgedPiece, stageLabel } from '../components/ForgedPiece';
import { XpBar } from '../components/XpBar';
import { Card, Screen, Section } from '../components/ui';
import { useGame } from '../lib/game';
import { useProfile } from '../lib/hooks';

export default function Character() {
  const nav = useNavigate();
  const profile = useProfile();
  const g = useGame();
  if (!profile || !g) return null;
  const maxAttr = Math.max(1, ...g.attributes.map((a) => a.level.level));
  const ghostDiff = g.ghost.you - g.ghost.ghost;

  return (
    <Screen title="Ficha">
      <Card className="text-center">
        <div className="text-xs uppercase tracking-wide text-stone-400">Nível {g.level.level}</div>
        <div className="text-2xl font-bold mt-1">{profile.name}</div>
        <div className="text-brasa-400">{g.title}</div>
        <XpBar level={g.level} className="mt-4 text-left" />
        <p className="text-xs text-stone-500 mt-2">
          {g.xp} XP no total · +{g.xpToday} hoje
          {g.nextTitle && ` · "${g.nextTitle.title}" no nível ${g.nextTitle.min}`}
        </p>
      </Card>

      <Section title="Atributos">
        <Card className="space-y-4">
          {g.attributes.map((a) => (
            <div key={a.id}>
              <div className="flex items-baseline justify-between">
                <span>
                  <span className="text-stone-400 mr-2">{a.icon}</span>
                  {a.label}
                </span>
                <span className="text-sm tabular-nums">nv {a.level.level}</span>
              </div>
              <div className="h-2 rounded-full bg-stone-700/70 mt-1 overflow-hidden">
                <div
                  className="h-full rounded-full bg-brasa-600"
                  style={{ width: `${((a.level.level - 1 + a.level.into / a.level.span) / maxAttr) * 100}%` }}
                />
              </div>
              <div className="text-xs text-stone-500 mt-0.5">
                {a.hint} · {a.points} pts
              </div>
            </div>
          ))}
        </Card>
      </Section>

      <Section title="Sequência">
        <Card className="flex items-center gap-4">
          <div className="text-4xl font-bold text-brasa-400 tabular-nums">{g.streak.current}</div>
          <div className="text-sm">
            <div>{g.streak.current === 1 ? 'dia ativo seguido' : 'dias ativos seguidos'}</div>
            <div className="text-stone-500">
              Melhor: {g.streak.best} · {g.streak.graceAvailable ? '1 folga disponível nesta semana' : 'folga da semana já usada'}
            </div>
          </div>
        </Card>
        <p className="text-xs text-stone-500">Dia ativo = ao menos uma missão feita. Perder 1 dia por semana não quebra a sequência.</p>
      </Section>

      <Section title="Rival fantasma">
        <Card>
          <p className="text-sm text-stone-400">
            {g.ghost.against === 'temporada'
              ? `Você na Têmpera anterior, no dia ${g.ghost.day}`
              : 'Você na semana passada, até o mesmo dia'}
          </p>
          <div className="grid grid-cols-2 gap-2 mt-3 text-center">
            <div className="rounded-xl bg-stone-900/60 p-3">
              <div className="text-2xl font-bold tabular-nums">{g.ghost.you}</div>
              <div className="text-xs text-stone-400">XP agora</div>
            </div>
            <div className="rounded-xl bg-stone-900/60 p-3 opacity-70">
              <div className="text-2xl font-bold tabular-nums">{g.ghost.ghost}</div>
              <div className="text-xs text-stone-400">XP do fantasma</div>
            </div>
          </div>
          <p className="text-sm mt-3">
            {ghostDiff > 0
              ? `Você está ${ghostDiff} XP à frente do seu fantasma.`
              : ghostDiff < 0
                ? `O fantasma está ${-ghostDiff} XP à frente. Uma missão já encurta a distância.`
                : 'Empate com o fantasma.'}
          </p>
        </Card>
      </Section>

      <Section title="Têmpera">
        {g.current ? (
          <Card onClick={() => nav('/tempera')} className="flex items-center gap-3">
            <ForgedPiece stage={g.current.stage} rank={g.current.rank.id} size={72} />
            <div>
              <div className="font-medium">
                Têmpera {g.current.season.number} · dia {Math.min(g.current.day, 66)} de 66
              </div>
              <div className="text-sm text-stone-400">
                {stageLabel(g.current.stage)} · {g.current.rank.label}
              </div>
            </div>
          </Card>
        ) : (
          <Card onClick={() => nav('/tempera/nova')}>Começar uma Têmpera de 66 dias →</Card>
        )}
      </Section>
    </Screen>
  );
}
