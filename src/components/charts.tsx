import { useState } from 'react';

/** Cor única de série, validada para o fundo escuro (OKLCH L dentro de 0,48–0,70). */
export const SERIES = '#ea580c';
const GRID = '#44403c';
const MUTED = '#a8a29e';

export interface Column {
  label: string;
  value: number;
  display: string;
}

/** Colunas de uma série, com toque para ver o valor. */
export function Columns({ data, height = 140, unit }: { data: Column[]; height?: number; unit: string }) {
  const [sel, setSel] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 320;
  const plotH = height - 22;
  const slot = w / data.length;
  const bw = Math.min(24, slot - 8);
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${height}`} className="w-full" role="img" aria-label={`Gráfico de colunas: ${unit}`}>
        <line x1={0} x2={w} y1={plotH} y2={plotH} stroke={GRID} strokeWidth={1} />
        {data.map((d, i) => {
          const h = (d.value / max) * (plotH - 18);
          const x = i * slot + (slot - bw) / 2;
          const y = plotH - h;
          const r = Math.min(4, h);
          return (
            <g key={i} onClick={() => setSel(sel === i ? null : i)} className="cursor-pointer">
              <rect x={i * slot} y={0} width={slot} height={height} fill="transparent" />
              {h > 0 && (
                <path
                  d={`M${x},${plotH} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${plotH} Z`}
                  fill={SERIES}
                  opacity={sel === null || sel === i ? 1 : 0.45}
                />
              )}
              {sel === i && (
                <text x={x + bw / 2} y={Math.max(10, y - 5)} textAnchor="middle" fontSize={11} fill="#e7e5e4">
                  {d.display}
                </text>
              )}
              <text x={i * slot + slot / 2} y={height - 6} textAnchor="middle" fontSize={10} fill={MUTED}>
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="text-xs text-stone-500 text-center">Toque numa coluna para ver o valor</p>
    </div>
  );
}

/** Dispersão previsto × real (1 a 10) com a diagonal de previsão perfeita. */
export function PredictionScatter({ points }: { points: { predicted: number; actual: number }[] }) {
  const [sel, setSel] = useState<number | null>(null);
  const size = 260;
  const pad = 28;
  const s = (v: number) => pad + ((v - 1) / 9) * (size - pad - 10);
  const sy = (v: number) => size - pad - ((v - 1) / 9) * (size - pad - 10);
  // Pontos iguais se sobrepõem: espalha um pouco para ficarem visíveis.
  const seen = new Map<string, number>();
  const placed = points.map((p) => {
    const k = `${p.predicted},${p.actual}`;
    const n = seen.get(k) ?? 0;
    seen.set(k, n + 1);
    const a = n * 2.4;
    return { ...p, dx: n ? Math.cos(a) * 4 : 0, dy: n ? Math.sin(a) * 4 : 0 };
  });
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-xs mx-auto block" role="img" aria-label="Chatice prevista no eixo x e real no eixo y">
      {[1, 5, 10].map((v) => (
        <g key={v}>
          <line x1={s(v)} x2={s(v)} y1={sy(1)} y2={sy(10)} stroke={GRID} strokeWidth={1} />
          <line x1={s(1)} x2={s(10)} y1={sy(v)} y2={sy(v)} stroke={GRID} strokeWidth={1} />
          <text x={s(v)} y={size - pad + 14} textAnchor="middle" fontSize={10} fill={MUTED}>
            {v}
          </text>
          <text x={pad - 8} y={sy(v) + 3} textAnchor="end" fontSize={10} fill={MUTED}>
            {v}
          </text>
        </g>
      ))}
      <line x1={s(1)} y1={sy(1)} x2={s(10)} y2={sy(10)} stroke={MUTED} strokeWidth={1.5} strokeDasharray="6 4" />
      <text x={s(10) - 2} y={sy(10) + 12} textAnchor="end" fontSize={9} fill={MUTED}>
        previsão perfeita
      </text>
      <text x={size / 2 + pad / 2} y={size - 2} textAnchor="middle" fontSize={10} fill={MUTED}>
        prevista
      </text>
      <text x={8} y={size / 2} textAnchor="middle" fontSize={10} fill={MUTED} transform={`rotate(-90 8 ${size / 2})`}>
        real
      </text>
      {placed.map((p, i) => (
        <g key={i} onClick={() => setSel(sel === i ? null : i)}>
          <circle cx={s(p.predicted) + p.dx} cy={sy(p.actual) + p.dy} r={12} fill="transparent" />
          <circle cx={s(p.predicted) + p.dx} cy={sy(p.actual) + p.dy} r={4.5} fill={SERIES} stroke="#292524" strokeWidth={2} />
        </g>
      ))}
      {sel !== null && (
        <text x={s(placed[sel].predicted)} y={sy(placed[sel].actual) - 10} textAnchor="middle" fontSize={11} fill="#e7e5e4">
          previu {placed[sel].predicted} · foi {placed[sel].actual}
        </text>
      )}
    </svg>
  );
}

/** Barra horizontal de fração 0 a 1, com o valor no fim. */
export function MeterRow({ label, value, sub }: { label: string; value: number | null; sub?: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="truncate">{label}</span>
        <span className="tabular-nums text-stone-300">{value == null ? '—' : `${Math.round(value * 100)}%`}</span>
      </div>
      <div className="h-2 rounded-full bg-stone-700/70 mt-1 overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${(value ?? 0) * 100}%`, background: SERIES }} />
      </div>
      {sub && <div className="text-xs text-stone-500 mt-0.5">{sub}</div>}
    </div>
  );
}
