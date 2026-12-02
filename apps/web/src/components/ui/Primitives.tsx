import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Contenedor de página con margen lateral consistente. */
export function Container({ className, ...rest }: ComponentProps<'div'>) {
  return <div className={cn('mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8', className)} {...rest} />;
}

/** Tarjeta base (borde 1px + brillo interior). `interactive` añade hover preciso. */
export function Card({ className, interactive, ...rest }: ComponentProps<'div'> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        'card group/card relative overflow-hidden',
        interactive && 'transition-[transform,border-color] duration-200 ease-(--ease-surface) hover:-translate-y-0.5 hover:border-outline-strong',
        className,
      )}
      {...rest}
    />
  );
}

/** Etiqueta índice editorial: "01 — EXPLORA". */
export function SectionLabel({ index, children, className }: { index?: string; children: ReactNode; className?: string }) {
  return (
    <p className={cn('font-mono text-xs font-medium tracking-[0.08em] text-primary uppercase', className)}>
      {index ? <span className="text-primary">{index} — </span> : null}
      <span className="text-muted">{children}</span>
    </p>
  );
}

/** Wordmark Impulso VE + sello "by Kinetia". */
export function Logo({ withKinetia = true, className }: { withKinetia?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-2.5', className)}>
      <svg viewBox="0 0 64 64" className="h-8 w-8" aria-hidden>
        <rect width="64" height="64" rx="16" fill="#171A1F" />
        <path d="M30 22 L23 29" stroke="#C8F135" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M27 15 L21 21" stroke="#C8F135" strokeOpacity="0.3" strokeWidth="3" strokeLinecap="round" fill="none" />
        <line x1="26" y1="35" x2="26" y2="51" stroke="#FF5A1F" strokeWidth="9" strokeLinecap="round" />
        <circle cx="37" cy="17" r="6.5" fill="#C8F135" />
      </svg>
      <span className="flex items-baseline gap-2 whitespace-nowrap">
        <span className="font-display text-lg font-extrabold tracking-tight">
          impulso
          <span className="ml-1.5 rounded-md bg-primary px-1.5 py-0.5 align-middle font-mono text-[10px] font-semibold tracking-widest text-[#0D0F12]">VE</span>
        </span>
        {withKinetia ? <span className="hidden font-mono text-[11px] text-muted min-[420px]:inline">by Kinetia</span> : null}
      </span>
    </span>
  );
}

/** Bloque de carga con shimmer (nunca spinners genéricos). */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn('relative overflow-hidden rounded-md bg-elevated', className)} aria-hidden>
      <div className="absolute inset-0 -translate-x-full animate-[rv-shimmer_1.3s_ease-in-out_infinite] bg-linear-to-r from-transparent via-fg/[0.06] to-transparent" />
    </div>
  );
}

/** Marco de teléfono para mockups de la landing. */
export function PhoneFrame({ children, className, tilt = 0 }: { children: ReactNode; className?: string; tilt?: number }) {
  return (
    <div
      className={cn(
        'relative w-[300px] rounded-[44px] border border-white/10 bg-[#050607] p-2.5 shadow-[0_40px_120px_-30px_rgba(255,90,31,0.35),inset_0_1px_0_rgba(255,255,255,0.08)]',
        className,
      )}
      // Sin inclinación por defecto: cualquier rotación/animación de la capa suaviza el texto.
      style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined}
    >
      {/* La pantalla del mockup es siempre oscura (como la app por defecto), también en tema claro. */}
      <div data-theme="dark" className="relative h-[610px] overflow-hidden rounded-[36px] bg-bg text-fg">
        <div aria-hidden className="absolute top-2 left-1/2 z-20 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
        {children}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-30 overflow-hidden rounded-[36px]">
          <div className="phone-sheen absolute inset-y-0 -left-1/2 w-1/2 animate-[rv-sheen_7s_ease-in-out_infinite] bg-linear-to-r from-transparent via-white/[0.07] to-transparent" />
        </div>
      </div>
    </div>
  );
}
