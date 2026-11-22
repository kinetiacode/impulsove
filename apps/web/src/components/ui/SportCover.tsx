import { contourOpacity, contourPaths, getSport, hexToRgba } from '@rutave/shared';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { SportGlyph } from './SportIcon';

/**
 * Portada de evento (Server Component). Con imagen propia: <img> con scrim.
 * Sin imagen: portada generativa determinista (mismo algoritmo que la app móvil).
 */
export function SportCover({
  sportSlug,
  seed,
  imageUrl,
  alt = '',
  scrim = 'soft',
  watermark = true,
  className,
  children,
}: {
  sportSlug: string;
  seed: string;
  imageUrl?: string | null;
  alt?: string;
  scrim?: 'none' | 'soft' | 'strong';
  watermark?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const sport = getSport(sportSlug);
  return (
    <div className={cn('relative isolate overflow-hidden bg-lowest', className)}>
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- imágenes externas ya optimizadas (WebP < 150 KB)
        <img src={imageUrl} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <>
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background: `linear-gradient(135deg, ${hexToRgba(sport.color, 0.55)} 0%, ${hexToRgba(sport.color, 0.12)} 55%, transparent 100%)`,
            }}
          />
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            {contourPaths(seed).map((d, i) => (
              <path key={i} d={d} stroke={sport.color} strokeOpacity={contourOpacity(i)} strokeWidth={0.45} fill="none" vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          {watermark ? (
            <SportGlyph
              slug={sportSlug}
              size={150}
              strokeWidth={1.1}
              color={hexToRgba(sport.color, 0.2)}
              className="absolute -top-3 -right-5 rotate-[-12deg]"
            />
          ) : null}
          <div aria-hidden className="grain absolute inset-0 opacity-60 mix-blend-overlay" />
        </>
      )}
      {scrim !== 'none' ? (
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, transparent ${scrim === 'strong' ? '25%' : '45%'}, rgba(13,15,18,${scrim === 'strong' ? 0.92 : 0.6}) 100%)`,
          }}
        />
      ) : null}
      {children ? <div className="relative z-10 h-full">{children}</div> : null}
    </div>
  );
}
