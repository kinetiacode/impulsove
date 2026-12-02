import { KINETIA_URL } from '@rutave/shared';
import { ArrowUpRight, Smartphone } from 'lucide-react';
import Link from 'next/link';
import { ButtonLink, Container, Logo } from '@/components/ui';
import { storeLinks } from '@/lib/env';

export function SiteHeader() {
  return (
    <header className="glass sticky top-0 z-40 border-b border-outline/60">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="RutaVE, inicio">
          <Logo />
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-7 font-display text-sm font-semibold text-muted md:flex">
          <Link href="/#como-funciona" className="transition-colors hover:text-fg">Cómo funciona</Link>
          <Link href="/#proximos" className="transition-colors hover:text-fg">Próximos eventos</Link>
          <Link href="/#publicar" className="transition-colors hover:text-fg">Publica tu evento</Link>
        </nav>
        <ButtonLink href="/#beta" size="md">
          Unirme a la beta
        </ButtonLink>
      </Container>
    </header>
  );
}

/** Botones de tienda reales si existen; si no, una sola llamada a la beta (nunca "Próximamente"). */
export function StoreButtons({ className }: { className?: string }) {
  const has = storeLinks.android || storeLinks.ios;
  if (!has) {
    return (
      <div className={className}>
        <ButtonLink href="/#beta" variant="surface" size="md" icon={<Smartphone size={16} aria-hidden />}>
          Android e iPhone · únete a la beta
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
      <Container className="grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-sm text-sm text-muted">
            El calendario neutral del deporte venezolano: carreras, partidos, torneos y grupos gratuitos de todos los deportes.
            No vendemos inscripciones: te llevamos al enlace oficial de cada organizador.
          </p>
          <StoreButtons />
        </div>
        <div className="space-y-3 text-sm">
          <p className="font-display text-xs font-bold tracking-widest text-muted uppercase">RutaVE</p>
          <ul className="space-y-2">
            <li><Link href="/#como-funciona" className="hover:text-primary">Cómo funciona</Link></li>
            <li><Link href="/#proximos" className="hover:text-primary">Próximos eventos</Link></li>
            <li><Link href="/#publicar" className="hover:text-primary">Publica tu evento gratis</Link></li>
            <li><Link href="/privacidad" className="hover:text-primary">Política de privacidad</Link></li>
          </ul>
        </div>
        <a
          href={KINETIA_URL}
          target="_blank"
          rel="noopener"
          className="card group flex flex-col justify-between gap-6 p-5 transition-colors hover:border-outline-strong"
        >
          <span className="font-mono text-xs text-muted">Diseñado y desarrollado por</span>
          <span className="font-display text-3xl font-extrabold tracking-[0.2em]">KINETIA</span>
          <span className="flex items-center gap-1 font-display text-sm font-bold text-primary">
            Conoce Kinetia <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
          </span>
        </a>
      </Container>
      <Container className="flex flex-col gap-2 border-t border-outline/60 py-6 font-mono text-xs text-muted sm:flex-row sm:justify-between">
        <span>© 2026 RutaVE by Kinetia · Venezuela</span>
        <span>Información verificada con cada organizador</span>
      </Container>
    </footer>
  );
}
