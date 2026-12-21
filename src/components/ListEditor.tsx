import { useState } from 'react';
import { Button } from './ui';

/** Edita uma lista curta de textos (locais, categorias, checklist). */
export function ListEditor({ items, onChange, placeholder }: { items: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [text, setText] = useState('');
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {items.map((x) => (
          <span key={x} className="inline-flex items-center gap-1 rounded-full bg-stone-700 px-3 py-1 text-sm">
            {x}
            <button aria-label={`Remover ${x}`} className="text-stone-400" onClick={() => onChange(items.filter((i) => i !== x))}>
              ✕
            </button>
          </span>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = text.trim();
          if (v && !items.includes(v)) onChange([...items, v]);
          setText('');
        }}
      >
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} />
        <Button variant="secondary" type="submit">
          +
        </Button>
      </form>
    </div>
  );
}
