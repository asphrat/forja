import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brasa-500 text-stone-950 active:bg-brasa-600 font-semibold',
  secondary: 'bg-stone-800 text-stone-100 active:bg-stone-700 border border-stone-700',
  ghost: 'text-stone-300 active:bg-stone-800',
  danger: 'bg-red-900/60 text-red-100 active:bg-red-900 border border-red-800',
};

export function Button({
  variant = 'primary',
  block,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean }) {
  return (
    <button
      className={`rounded-xl px-4 py-3 text-base transition disabled:opacity-40 ${VARIANTS[variant]} ${block ? 'w-full' : ''} ${className}`}
      {...rest}
    />
  );
}

export function Card({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl bg-stone-800/70 border border-stone-700/60 p-4 ${onClick ? 'active:bg-stone-800 cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export function Screen({
  title,
  back,
  right,
  children,
}: {
  title?: string;
  back?: boolean | string;
  right?: ReactNode;
  children: ReactNode;
}) {
  const nav = useNavigate();
  return (
    <div className="mx-auto max-w-md px-4 pt-safe pb-28">
      {(title || back) && (
        <header className="flex items-center gap-2 mb-4 min-h-10">
          {back && (
            <button
              aria-label="Voltar"
              className="-ml-2 px-2 py-1 text-2xl text-stone-400"
              onClick={() => (typeof back === 'string' ? nav(back) : nav(-1))}
            >
              ‹
            </button>
          )}
          {title && <h1 className="text-xl font-semibold flex-1">{title}</h1>}
          {right}
        </header>
      )}
      {children}
    </div>
  );
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="mt-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-sm uppercase tracking-wide text-stone-400">{title}</h2>
        {action}
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T | undefined;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-full px-3 py-1.5 text-sm border ${
            value === o.value ? 'bg-brasa-500 text-stone-950 border-brasa-500' : 'border-stone-600 text-stone-300'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Scale({
  min,
  max,
  value,
  onChange,
  low,
  high,
}: {
  min: number;
  max: number;
  value: number | undefined;
  onChange: (n: number) => void;
  low?: string;
  high?: string;
}) {
  const nums = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <div>
      <div className="flex gap-1">
        {nums.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`flex-1 rounded-lg py-2.5 text-sm font-medium border ${
              value === n ? 'bg-brasa-500 text-stone-950 border-brasa-500' : 'border-stone-700 bg-stone-800 text-stone-300'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      {(low || high) && (
        <div className="flex justify-between text-xs text-stone-500 mt-1">
          <span>{low}</span>
          <span>{high}</span>
        </div>
      )}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  return (
    <label className="flex items-center justify-between gap-3 py-2">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`w-12 h-7 rounded-full p-0.5 transition ${checked ? 'bg-brasa-500' : 'bg-stone-700'}`}
      >
        <span className={`block w-6 h-6 rounded-full bg-white transition ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </label>
  );
}

export function Badge({ children, tone = 'stone' }: { children: ReactNode; tone?: 'stone' | 'brasa' | 'green' | 'amber' | 'sky' }) {
  const c = {
    stone: 'bg-stone-700 text-stone-200',
    brasa: 'bg-brasa-500/20 text-brasa-400',
    green: 'bg-emerald-500/15 text-emerald-300',
    amber: 'bg-amber-500/15 text-amber-300',
    sky: 'bg-sky-500/15 text-sky-300',
  }[tone];
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs ${c}`}>{children}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-stone-500 text-sm py-4 text-center">{children}</p>;
}
