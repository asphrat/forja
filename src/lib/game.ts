import { useLiveQuery } from 'dexie-react-hooks';
import { loadGameInput, todayKey } from '../db/actions';
import { db, type Season } from '../db/schema';
import {
  attributeLevel,
  attributePoints,
  dayMissions,
  ghostComparison,
  isActiveDay,
  isSeasonOver,
  levelInfo,
  nextRank,
  nextTitle,
  pieceStage,
  rankFor,
  seasonDay,
  seasonScore,
  streak,
  titleFor,
  totalXp,
  xpBetween,
  xpEvents,
  type Attribute,
  type GameInput,
} from '../engine/game';

export const ATTRIBUTES: { id: Attribute; label: string; icon: string; hint: string }[] = [
  { id: 'foco', label: 'Foco', icon: '◎', hint: 'Sessões de foco e tarefas concluídas' },
  { id: 'constancia', label: 'Constância', icon: '⛓', hint: 'Hábitos feitos, check-ins e marcos' },
  { id: 'corpo', label: 'Corpo', icon: '⚒', hint: 'Hábitos de sono, corpo e cuidado' },
  { id: 'mente', label: 'Mente', icon: '✎', hint: 'Hábitos de mente, estudo e diário' },
];

/** Tudo do jogo, calculado a partir dos dados do banco. */
export function computeGame(input: GameInput, seasons: Season[], today = todayKey()) {
  const events = xpEvents(input, today);
  const xp = totalXp(events);
  const level = levelInfo(xp);
  const attrs = attributePoints(events);
  const firstDay = input.habits
    .map((h) => h.startedOn)
    .filter((d): d is string => !!d)
    .sort()[0];
  const streakInfo = streak((d) => isActiveDay(input, d), input.frozen, firstDay, today);
  const sorted = [...seasons].sort((a, b) => a.number - b.number);
  const current = [...sorted].reverse().find((s) => !s.closedAt);
  const previous = current ? sorted.filter((s) => s.number < current.number).pop() : sorted[sorted.length - 1];
  const score = current ? seasonScore(input, current.startDate, today) : null;

  return {
    today,
    input,
    events,
    xp,
    xpToday: xpBetween(events, today, today),
    level,
    title: titleFor(level.level),
    nextTitle: nextTitle(level.level),
    attributes: ATTRIBUTES.map((a) => ({ ...a, points: attrs[a.id], level: attributeLevel(attrs[a.id]) })),
    streak: streakInfo,
    missions: dayMissions(input, today),
    seasons: sorted,
    current: current && {
      season: current,
      day: seasonDay(current.startDate, today),
      over: isSeasonOver(current.startDate, today),
      score,
      rank: rankFor(score),
      nextRank: nextRank(score),
      stage: pieceStage(current.startDate, today),
    },
    previous,
    ghost: ghostComparison(events, today, current, current ? previous : undefined),
  };
}

export type Game = ReturnType<typeof computeGame>;

export function useGame(): Game | undefined {
  const today = todayKey();
  return useLiveQuery(async () => {
    const [input, seasons] = await Promise.all([loadGameInput(), db.seasons.toArray()]);
    return computeGame(input, seasons, today);
  }, [today]);
}
