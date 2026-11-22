import { SearchX } from 'lucide-react';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { ButtonLink, Container, Glow } from '@/components/ui';

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="relative overflow-x-clip">
        <Glow className="-top-20 left-1/2 h-96 w-[700px] -translate-x-1/2" />
        <Container className="relative flex min-h-[60vh] flex-col items-center justify-center gap-5 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <SearchX size={30} aria-hidden />
          </span>
          <h1 className="font-display text-4xl font-extrabold tracking-tight">No encontramos esta página</h1>
          <p className="max-w-md text-muted">
            Puede que el evento haya sido retirado por el organizador o que el enlace esté incompleto.
          </p>
          <ButtonLink href="/#proximos">Ver próximas carreras</ButtonLink>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
