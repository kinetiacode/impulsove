import { hexToRgba } from '@impulsove/shared';
import { cn } from '@/lib/cn';

/** Resplandor radial ambiental (10–15 % del primario). Decorativo, sin eventos. */
export function Glow({
  color = '#FF5A1F',
  intensity = 0.14,
  className,
}: {
  color?: string;
  intensity?: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn('pointer-events-none absolute -z-0 rounded-full blur-3xl', className)}
      style={{
        background: `radial-gradient(closest-side, ${hexToRgba(color, intensity)}, ${hexToRgba(color, intensity * 0.35)} 55%, transparent)`,
      }}
    />
  );
}
