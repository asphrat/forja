import { useEffect, useRef, useState } from 'react';
import type { Game } from '../lib/game';

/** Mostra "+N XP" quando o XP sobe e um aviso quando o nível sobe. */
export function XpToast({ game }: { game: Game | undefined }) {
  const prev = useRef<{ xp: number; level: number } | null>(null);
  const [msg, setMsg] = useState<{ text: string; big: boolean; key: number } | null>(null);

  useEffect(() => {
    if (!game) return;
    const p = prev.current;
    prev.current = { xp: game.xp, level: game.level.level };
    if (!p || game.xp <= p.xp) return;
    const up = game.level.level > p.level;
    setMsg({
      text: up ? `Nível ${game.level.level}! ${game.title}` : `+${game.xp - p.xp} XP`,
      big: up,
      key: Date.now(),
    });
    const id = setTimeout(() => setMsg(null), up ? 3500 : 1800);
    return () => clearTimeout(id);
  }, [game]);

  if (!msg) return null;
  return (
    <div key={msg.key} className="fixed top-0 inset-x-0 flex justify-center pt-safe z-40 pointer-events-none">
      <div
        className={`mt-2 rounded-full px-4 py-2 font-semibold shadow-lg animate-[toast_0.3s_ease-out] ${
          msg.big ? 'bg-amber-400 text-stone-950 text-lg' : 'bg-brasa-500 text-stone-950'
        }`}
      >
        {msg.text}
      </div>
    </div>
  );
}
