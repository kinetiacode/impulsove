'use client';

import { getSport, type EditionCardRow } from '@impulsove/shared';
import { useMemo, useState } from 'react';
import { SportGlyph } from '@/components/ui';
import { cn } from '@/lib/cn';
import { EventTile } from './EventTile';

const MAX_TILES = 6;

/**
 * Próximos eventos con filtro por deporte en vivo: solo aparecen deportes que tienen eventos
 * (nunca una pestaña vacía) y al cambiar de filtro las tarjetas entran escalonadas.
 */
export function EventsExplorer({ editions }: { editions: EditionCardRow[] }) {
  const [sport, setSport] = useState<string>('all');
  const [touched, setTouched] = useState(false);

  const sports = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of editions) counts.set(e.sport_slug, (counts.get(e.sport_slug) ?? 0) + 1);
    return [...counts.entries()];
  }, [editions]);

  const filtered = sport === 'all' ? editions : editions.filter((e) => e.sport_slug === sport);
  const shown = filtered.slice(0, MAX_TILES);

  function pick(next: string) {
    setTouched(true);
    setSport(next);
  }

  return (
    <div>
      {sports.length > 1 ? (
        // Padding vertical: el chip sube 2 px al pasar el cursor y `overflow-x-auto` recorta lo que se salga
        // (en móvil es un carrusel horizontal; desde `sm` se envuelve y ya no recorta).
        <div
          role="group"
          aria-label="Filtrar por deporte"
          className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pt-2 pb-3 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          <FilterChip active={sport === 'all'} onClick={() => pick('all')} label="Todos" count={editions.length} color="var(--rv-primary)" />
          {sports.map(([slug, count]) => {
            const meta = getSport(slug);
            return (
              <FilterChip
                key={slug}
                active={sport === slug}
                onClick={() => pick(slug)}
                label={meta.name}
                count={count}
                color={meta.color}
                // Activo: el icono hereda el texto oscuro (si no, el color del deporte se pierde sobre su propio fondo).
                icon={<SportGlyph slug={slug} size={15} color={sport === slug ? 'currentColor' : meta.color} />}
              />
            );
          })}
        </div>
      ) : null}

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((e, i) => (
          <div
            // La key incluye el filtro: al cambiar, las tarjetas se remontan y la entrada se repite.
            key={`${sport}-${e.id}`}
            className={touched ? 'h-full min-w-0 rise' : 'h-full min-w-0 reveal'}
            style={touched ? { ['--rv-delay' as string]: `${i * 70}ms` } : undefined}
          >
            <EventTile edition={e} />
          </div>
        ))}
      </div>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  count,
  icon,
  color,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  icon?: React.ReactNode;
  /** Color del deporte: fondo del chip cuando está activo. */
  color: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      style={active ? { backgroundColor: color, borderColor: color, boxShadow: `0 8px 24px -10px ${color}` } : undefined}
      className={cn(
        'flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 font-display text-sm font-bold whitespace-nowrap transition-all duration-200 active:scale-95',
        active
          ? 'text-[#0D0F12]'
          : 'border-outline bg-surface text-fg hover:-translate-y-0.5 hover:border-outline-strong',
      )}
    >
      {icon}
      {label}
      <span className={cn('rounded-full px-1.5 font-mono text-[11px]', active ? 'bg-black/20' : 'bg-fg/10 text-muted')}>{count}</span>
    </button>
  );
}
