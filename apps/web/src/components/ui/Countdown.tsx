'use client';

import { getCountdown } from '@impulsove/shared';
import { cn } from '@/lib/cn';
import { useNow } from '@/lib/use-now';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Contador vivo DD : HH : MM : SS en Red Hat Mono.
 * La hora solo se lee en el cliente (useNow): el prerender emite "--" con el mismo
 * ancho (números tabulares), así no hay error de hidratación ni salto de layout.
 */
export function Countdown({ startsAt, className, size = 'lg' }: { startsAt: string; className?: string; size?: 'md' | 'lg' }) {
  const now = useNow();

  const c = now ? getCountdown(startsAt, now) : null;
  if (c?.isPast) return <p className={cn('font-mono text-muted', className)}>FINALIZADO</p>;
  if (c?.isToday) return <p className={cn('font-mono font-semibold text-tertiary', className)}>¡ES HOY!</p>;

  const units: [number | null, string][] = [
    [c?.days ?? null, 'Días'],
    [c?.hours ?? null, 'Hrs'],
    [c?.minutes ?? null, 'Min'],
    [c?.seconds ?? null, 'Seg'],
  ];
  return (
    <div role="timer" aria-label={c ? `Faltan ${c.days} días y ${c.hours} horas` : 'Cuenta regresiva'} className={cn('flex items-start', className)}>
      {units.map(([v, label], i) => (
        <div key={label} className="flex items-start">
          {i > 0 ? <span className={cn('mx-1.5 font-mono text-outline-strong', size === 'lg' ? 'text-4xl' : 'text-xl')}>:</span> : null}
          <div className="flex min-w-[2.6ch] flex-col items-center">
            <span
              className={cn('font-mono font-semibold tabular tracking-tight', size === 'lg' ? 'text-4xl leading-none' : 'text-xl')}
            >
              {v == null ? '--' : pad(v)}
            </span>
            <span className="mt-1 font-display text-[10px] font-bold tracking-[0.12em] text-muted uppercase">{label}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
