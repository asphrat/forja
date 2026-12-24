import { useId } from 'react';
import { RANK_COLOR, type RankId } from '../engine/game';

const STAGE_LABEL = ['Lingote bruto', 'No fogo', 'Alongada', 'Ganhando forma', 'Com cabo', 'Peça acabada'];
export const stageLabel = (stage: number) => STAGE_LABEL[Math.max(0, Math.min(5, stage))];

/**
 * A peça que vai sendo forjada ao longo dos 66 dias: de um lingote bruto a uma
 * lâmina acabada. A cor do metal segue o rank da temporada. Desenho próprio.
 */
export function ForgedPiece({ stage, rank, size = 160 }: { stage: number; rank: RankId; size?: number }) {
  const uid = useId().replace(/:/g, '');
  const metal = RANK_COLOR[rank];
  const hot = stage === 1 || stage === 2;
  const fill = hot ? `url(#brasa${uid})` : `url(#metal${uid})`;
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={`${stageLabel(stage)}, metal ${rank}`}>
      <defs>
        <linearGradient id={`metal${uid}`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.35" stopColor={metal} />
          <stop offset="1" stopColor={metal} stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id={`brasa${uid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#fde68a" />
          <stop offset="0.5" stopColor="#f97316" />
          <stop offset="1" stopColor="#b91c1c" />
        </linearGradient>
        <radialGradient id={`glow${uid}`}>
          <stop offset="0" stopColor="#f97316" stopOpacity="0.45" />
          <stop offset="1" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* bigorna */}
      <path d="M40 168 h120 l-14 -14 h-92 z" fill="#44403c" />
      <rect x="62" y="168" width="76" height="14" rx="3" fill="#292524" />
      {(hot || stage === 0) && <circle cx="100" cy="120" r="70" fill={`url(#glow${uid})`} />}

      {stage === 0 && <rect x="68" y="128" width="64" height="24" rx="5" fill={fill} />}
      {(stage === 1 || stage === 2) && (
        <rect x={stage === 1 ? 60 : 36} y={stage === 1 ? 132 : 138} width={stage === 1 ? 80 : 128} height={stage === 1 ? 20 : 13} rx="5" fill={fill} />
      )}
      {stage === 3 && <path d="M30 146 L150 140 L172 146 L150 152 Z" fill={fill} />}
      {stage >= 4 && (
        <g transform={stage === 5 ? 'rotate(-35 100 100)' : undefined}>
          <path d="M62 143 L160 137 L184 143 L160 149 L62 149 Z" fill={fill} />
          <path d="M62 146 L176 143" stroke="#fff" strokeOpacity={stage === 5 ? 0.6 : 0.25} strokeWidth="1.5" />
          <rect x="54" y="132" width="8" height="28" rx="2" fill="#57534e" />
          <rect x="22" y="141" width="32" height="10" rx="4" fill="#7c2d12" />
          <circle cx="20" cy="146" r="6" fill="#57534e" />
        </g>
      )}
      {stage === 5 && (
        <g fill="#fff" opacity="0.85">
          <path d="M150 52 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z" />
          <path d="M120 86 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" />
        </g>
      )}
      {hot && (
        <g fill="#fbbf24">
          <circle cx="70" cy="110" r="2" />
          <circle cx="120" cy="100" r="1.5" />
          <circle cx="140" cy="118" r="2" />
        </g>
      )}
    </svg>
  );
}
