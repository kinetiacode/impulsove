import { KINETIA_URL } from '@impulsove/shared';
import { ArrowUpRight, Smartphone } from 'lucide-react';
import Link from 'next/link';
import { ButtonLink, Container, KinetiaMark, Logo } from '@/components/ui';
import { storeLinks } from '@/lib/env';
import { MobileNav } from './MobileNav';
import { ThemeToggle } from './ThemeToggle';

export function SiteHeader() {
  return (
    <header className="glass sticky top-0 z-40 border-b border-outline/60">
      <Container className="flex h-16 items-center justify-between gap-2 sm:gap-4">
        <Link href="/" aria-label="Impulso VE, inicio">
          <Logo />
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-7 font-display text-sm font-semibold whitespace-nowrap text-muted lg:flex">
          <Link href="/#como-funciona" className="transition-colors hover:text-fg">Cómo funciona</Link>
          <Link href="/#proximos" className="transition-colors hover:text-fg">Próximos eventos</Link>
          <Link href="/#publicar" className="transition-colors hover:text-fg">Publica tu evento</Link>
        </nav>
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          <MobileNav />
          <ButtonLink href="/#beta" size="md">
            <span className="sm:hidden">Avísame</span>
            <span className="hidden sm:inline">Avísame al lanzar</span>
          </ButtonLink>
        </div>
      </Container>
      <div aria-hidden className="scroll-progress absolute inset-x-0 -bottom-px h-0.5 bg-primary" />
    </header>
  );
}

/** Botones de tienda reales si existen; si no, una sola llamada a la lista de aviso (nunca "Próximamente"). */
export function StoreButtons({ className }: { className?: string }) {
  const has = storeLinks.android || storeLinks.ios;
  if (!has) {
    return (
      <div className={className}>
        <ButtonLink href="/#beta" variant="surface" size="md" icon={<Smartphone size={16} aria-hidden />}>
          Android e iPhone · avísame al lanzar
        </ButtonLink>
      </div>
    );
  }
  return (
    <div className={`flex flex-wrap gap-2 ${className ?? ''}`}>
      {storeLinks.android ? (
        <ButtonLink href={storeLinks.android} variant="surface" size="md">Google Play</ButtonLink>
      ) : null}
      {storeLinks.ios ? (
        <ButtonLink href={storeLinks.ios} variant="surface" size="md">App Store</ButtonLink>
      ) : null}
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-outline/60 bg-lowest">
      <Container className="grid grid-cols-1 gap-10 py-14 max-md:text-center md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-4 max-md:flex max-md:flex-col max-md:items-center">
          <Logo />
          <p className="font-display text-base font-bold tracking-tight">Tu próximo impulso.</p>
          <p className="max-w-sm text-sm text-muted max-md:mx-auto">
            El calendario neutral de eventos deportivos de Venezuela: running, trail, funcional, ciclismo, triatlón, natación, run clubs y más.
            No vendemos inscripciones: te llevamos al enlace oficial de cada organizador.
          </p>
          <StoreButtons />
        </div>
        <div className="space-y-3 text-sm">
          <p className="font-display text-xs font-bold tracking-widest text-muted uppercase">Impulso VE</p>
          <ul>
            <li><Link href="/#como-funciona" className="inline-block py-2.5 hover:text-primary md:py-1.5">Cómo funciona</Link></li>
            <li><Link href="/#proximos" className="inline-block py-2.5 hover:text-primary md:py-1.5">Próximos eventos</Link></li>
            <li><Link href="/#publicar" className="inline-block py-2.5 hover:text-primary md:py-1.5">Publica tu evento gratis</Link></li>
            <li><Link href="/privacidad" className="inline-block py-2.5 hover:text-primary md:py-1.5">Política de privacidad</Link></li>
            <li><Link href="/bot" className="inline-block py-2.5 hover:text-primary md:py-1.5">Fuentes, correcciones y retiro</Link></li>
          </ul>
        </div>
        <a
          href={KINETIA_URL}
          target="_blank"
          rel="noopener"
          className="card group flex flex-col justify-between gap-6 p-5 transition-colors hover:border-outline-strong max-md:items-center"
        >
          <span className="font-mono text-xs text-muted">Diseñado y desarrollado por</span>
          <span className="flex items-center gap-1 font-display text-3xl font-extrabold tracking-[0.2em]">
            <KinetiaMark className="size-9 shrink-0 rounded-[25%]" />
            <span className="sr-only">Kinetia</span>
            <span aria-hidden>INETIA</span>
          </span>
          <span className="flex items-center gap-1 font-display text-sm font-bold text-primary">
            Conoce Kinetia <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
          </span>
        </a>
      </Container>
      <Container className="flex flex-col gap-2 border-t border-outline/60 py-6 font-mono text-xs text-muted max-sm:text-center sm:flex-row sm:justify-between">
        <span>© 2026 Impulso VE by Kinetia · Venezuela</span>
        <span>Datos tomados de los canales oficiales de cada organizador</span>
      </Container>
    </footer>
  );
}
