'use client';

import { getCountdown } from '@impulsove/shared';
import { useNow } from '@/lib/use-now';
import { CountdownBadge } from './Badge';

/**
 * Badge "Faltan X días". El prerender no puede leer la hora: muestra `fallback`
 * (p. ej. la fecha corta) y el cliente lo cambia por la cuenta regresiva.
 */
export function CountdownLabel({ startsAt, fallback, appearance = 'tint' }: { startsAt: string; fallback: string; appearance?: 'tint' | 'glass' }) {
  const now = useNow();
  return <CountdownBadge label={now ? getCountdown(startsAt, now).label : fallback} appearance={appearance} />;
}
