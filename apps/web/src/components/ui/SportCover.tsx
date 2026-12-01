import { contourOpacity, contourPaths, getSport, hexToRgba, seededRandom } from '@impulsove/shared';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { SportGlyph } from './SportIcon';

const FADE_STOPS: ReadonlyArray<readonly [pct: number, alpha: number]> = [
  [0, 0],
  [35, 0],
  [50, 0.12],
  [62, 0.32],
  [74, 0.58],
  [86, 0.84],
  [95, 0.96],
  [100, 1],
];
const FADE_TO_BACKGROUND = `linear-gradient(180deg, ${FADE_STOPS.map(
  ([pct, alpha]) => `color-mix(in srgb, var(--rv-background) ${alpha * 100}%, transparent) ${pct}%`,
).join(', ')})`;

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
  /** `fade`: se funde por completo con el fondo de la página (cabeceras de ficha). */
  scrim?: 'none' | 'soft' | 'strong' | 'fade';
  watermark?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const sport = getSport(sportSlug);
  const rand = seededRandom(`${seed}:light`);
  const glowX = Math.round(60 + rand() * 35);
  const glowY = Math.round(-10 + rand() * 30);
  // Contraste: los deportes lima/verdes llevan acento cálido; el resto, lima.
  const accent = sport.color.toLowerCase() === '#c8f135' ? '#FFB020' : '#C8F135';
  return (
    <div
      className={cn('relative isolate overflow-hidden bg-lowest', className)}
      // El arte generativo siempre se pinta sobre noche, también en tema claro (si no, se ve lavado).
      style={imageUrl ? undefined : { backgroundColor: '#0D0F12' }}
    >
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- imágenes externas ya optimizadas (WebP < 150 KB)
        <img src={imageUrl} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <>
          {/* Atmósfera: dos focos de luz (el del deporte y uno cálido/lima de contraste) + viñeta.
              La posición varía por semilla: cada evento tiene su propia "luz". */}
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background: [
                `radial-gradient(75% 95% at ${glowX}% ${glowY}%, ${hexToRgba(sport.color, 0.62)} 0%, ${hexToRgba(sport.color, 0.2)} 45%, transparent 75%)`,
                `radial-gradient(60% 80% at ${100 - glowX}% 105%, ${hexToRgba(accent, 0.22)} 0%, transparent 70%)`,
                `linear-gradient(160deg, ${hexToRgba(sport.color, 0.14)} 0%, rgba(8,10,13,0.55) 100%)`,
              ].join(', '),
            }}
          />
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            {contourPaths(seed).map((d, i) => (
              <path key={i} d={d} stroke="#fff" strokeOpacity={contourOpacity(i) * 0.5} strokeWidth={0.5} fill="none" vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          {watermark ? (
            <SportGlyph
              slug={sportSlug}
              size={190}
              strokeWidth={1.2}
              color="rgba(255,255,255,0.2)"
              className="absolute -top-5 -right-8 rotate-[-10deg] drop-shadow-[0_0_24px_rgba(255,255,255,0.18)]"
            />
          ) : null}
          {/* Destello diagonal, como luz de estadio. */}
          <div
            aria-hidden
            className="absolute inset-0"
            style={{ background: 'linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.09) 48%, transparent 60%)' }}
          />
          <div aria-hidden className="grain absolute inset-0 opacity-60 mix-blend-overlay" />
        </>
      )}
      {scrim === 'fade' ? (
        // Degradé que termina en el fondo EXACTO de la página (opaco al 100 %, válido en tema claro y
        // oscuro) con curva suave, para que la portada se funda con el contenido sin línea de corte.
        <div aria-hidden className="absolute inset-x-0 -bottom-px top-0" style={{ background: FADE_TO_BACKGROUND }} />
      ) : scrim === 'soft' ? (
        // Tarjetas: se funde con la superficie de la tarjeta (sirve en tema claro y oscuro).
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: imageUrl
              ? 'linear-gradient(180deg, transparent 45%, color-mix(in srgb, var(--rv-surface) 70%, transparent) 100%)'
              : 'linear-gradient(180deg, transparent 50%, rgba(13,15,18,0.5) 100%)',
          }}
        />
      ) : scrim === 'strong' ? (
        // Texto claro sobre la portada: siempre oscuro (el contenido se re-escopa a tema oscuro).
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: 'linear-gradient(180deg, transparent 25%, rgba(13,15,18,0.92) 100%)' }}
        />
      ) : null}
      {children ? (
        // Con scrim oscuro el texto va sobre fondo oscuro aunque la página esté en tema claro:
        // se re-escopan los tokens a "dark". Con `fade` el contenido queda sobre el fondo de la página.
        <div
          className={cn('relative z-10 h-full', scrim !== 'fade' && 'text-fg')}
          data-theme={scrim !== 'fade' ? 'dark' : undefined}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
