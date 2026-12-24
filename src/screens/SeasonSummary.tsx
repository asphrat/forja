import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ForgedPiece } from '../components/ForgedPiece';
import { Button, Card, Screen } from '../components/ui';
import { closeSeason, todayKey } from '../db/actions';
import { db } from '../db/schema';
import { config } from '../engine/config';
import { addDays } from '../engine/dates';
import { isActiveDay, isSeasonOver, RANK_COLOR, rankFor, seasonEnd, xpBetween, type RankId } from '../engine/game';
import { useGame } from '../lib/game';

export default function SeasonSummary() {
  const { id } = useParams();
  const nav = useNavigate();
  const g = useGame();
  const season = useLiveQuery(() => db.seasons.get(Number(id)), [id]);

  // Ao abrir o resumo de uma Têmpera que já acabou, ela é fechada com o rank final.
  useEffect(() => {
    if (season && !season.closedAt && isSeasonOver(season.startDate, todayKey())) void closeSeason(season.id!);
  }, [season]);

  if (!g || !season) return null;
  const end = seasonEnd(season.startDate);
  const last = end < g.today ? end : g.today;
  let active = 0;
  let counted = 0;
  for (let d = season.startDate; d <= last; d = addDays(d, 1)) {
    if (g.input.frozen(d)) continue;
    counted++;
    if (isActiveDay(g.input, d)) active++;
  }
  const xp = xpBetween(g.events, season.startDate, last);
  const rankId = (season.finalRank ?? rankFor(season.finalScore ?? null).id) as RankId;
  const rank = config.game.ranks.find((r) => r.id === rankId)!;
  const automated = g.input.habits.filter((h) => h.reachedAutomaticOn && h.reachedAutomaticOn >= season.startDate && h.reachedAutomaticOn <= last).length;
  const prev = g.seasons.filter((s) => s.number < season.number && s.closedAt).pop();
  const prevXp = prev ? xpBetween(g.events, prev.startDate, seasonEnd(prev.startDate)) : null;

  return (
    <Screen title={`Têmpera ${season.number}`} back="/tempera">
      <Card className="text-center">
        <div className="flex justify-center">
          <ForgedPiece stage={5} rank={rankId} size={220} />
        </div>
        <div className="text-sm text-stone-400">Peça forjada em</div>
        <div className="text-3xl font-bold" style={{ color: RANK_COLOR[rankId] }}>
          {rank.label}
        </div>
        <div className="text-stone-400">{season.finalScore ?? '—'} pontos</div>
      </Card>

      <div className="grid grid-cols-3 gap-2 mt-3">
        <Card className="text-center px-2">
          <div className="text-2xl font-bold">{xp}</div>
          <div className="text-xs text-stone-400">XP na temporada</div>
        </Card>
        <Card className="text-center px-2">
          <div className="text-2xl font-bold">
            {active}/{counted}
          </div>
          <div className="text-xs text-stone-400">dias ativos</div>
        </Card>
        <Card className="text-center px-2">
          <div className="text-2xl font-bold">{automated}</div>
          <div className="text-xs text-stone-400">hábitos automáticos</div>
        </Card>
      </div>

      {prev && prevXp !== null && (
        <Card className="mt-3 text-sm">
          Contra a Têmpera {prev.number} ({config.game.ranks.find((r) => r.id === prev.finalRank)?.label}, {prevXp} XP):{' '}
          {xp > prevXp ? `você venceu o fantasma por ${xp - prevXp} XP.` : xp < prevXp ? `o fantasma ficou ${prevXp - xp} XP à frente desta vez.` : 'empate.'}
        </Card>
      )}

      <Button block className="mt-6" onClick={() => nav('/tempera/nova')}>
        Começar a próxima Têmpera
      </Button>
    </Screen>
  );
}
