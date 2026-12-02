'use client';

import { caracasParts, formatVerified, MONTHS_SHORT } from '@impulsove/shared';
import { useNow } from '@/lib/use-now';

/**
 * "Verificado hace 2 días". Lo relativo depende de la hora actual, que el prerender no puede leer:
 * el servidor emite la fecha absoluta y el cliente la convierte en relativa.
 */
export function VerifiedLabel({ at }: { at: string }) {
  const now = useNow();
  if (now) return <>{formatVerified(at, now)}</>;
  const p = caracasParts(at);
  return <>Verificado el {p.day} {MONTHS_SHORT[p.month]}</>;
}
