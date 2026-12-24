import type { LevelInfo } from '../engine/game';

export function XpBar({ level, className = '' }: { level: LevelInfo; className?: string }) {
  const pct = level.span ? (level.into / level.span) * 100 : 0;
  return (
    <div className={className}>
      <div className="h-2 rounded-full bg-stone-700/70 overflow-hidden">
        <div className="h-full rounded-full bg-brasa-500 transition-all duration-700" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex justify-between text-xs text-stone-500 mt-1 tabular-nums">
        <span>Nível {level.level}</span>
        <span>
          {level.into}/{level.span} XP
        </span>
      </div>
    </div>
  );
}
