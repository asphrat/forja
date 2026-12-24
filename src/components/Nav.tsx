import { NavLink } from 'react-router-dom';

const items = [
  { to: '/', label: 'Início', icon: '🔥' },
  { to: '/tarefas', label: 'Tarefas', icon: '✓' },
  { to: '/rotinas', label: 'Rotinas', icon: '↻' },
  { to: '/ficha', label: 'Ficha', icon: '⚔' },
  { to: '/painel', label: 'Painel', icon: '▦' },
];

export function Nav() {
  return (
    <nav className="fixed bottom-0 inset-x-0 bg-stone-900/95 backdrop-blur border-t border-stone-800 pb-safe z-20">
      <div className="mx-auto max-w-md grid grid-cols-5">
        {items.map((i) => (
          <NavLink
            key={i.to}
            to={i.to}
            end={i.to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center py-2 text-xs ${isActive ? 'text-brasa-400' : 'text-stone-400'}`
            }
          >
            <span className="text-lg leading-6">{i.icon}</span>
            {i.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
