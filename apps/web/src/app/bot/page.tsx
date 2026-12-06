import { KINETIA_URL } from '@impulsove/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { Container, SectionLabel } from '@/components/ui';
import { contactEmail } from '@/lib/env';

export const metadata: Metadata = {
  title: 'ImpulsoVE-bot',
  description: 'Qué datos recoge el bot de Impulso VE en webs públicas de eventos, cómo limitarlo y cómo pedir que corrijamos o retiremos un evento.',
  alternates: { canonical: '/bot' },
};

const UPDATED = '5 de diciembre de 2026';

/**
 * Página a la que enlaza el User-Agent del bot de ingesta (`ImpulsoVE-bot/1.0 (+<web>/bot)`).
 * Refleja lo que hace `supabase/functions/ingest` y los criterios de `design/fuentes-ingesta.md`.
 */
export default function BotPage() {
  const contact = contactEmail ? (
    <a href={`mailto:${contactEmail}`} className="text-primary underline underline-offset-2">{contactEmail}</a>
  ) : (
    <a href={KINETIA_URL} target="_blank" rel="noopener" className="text-primary underline underline-offset-2">kinetiacode.com</a>
  );

  return (
    <>
      <SiteHeader />
      <main>
        <Container className="max-w-3xl py-16">
          <SectionLabel>Transparencia</SectionLabel>
          <h1 className="mt-4 font-display text-5xl leading-none font-extrabold tracking-[-0.03em]">ImpulsoVE-bot</h1>
          <p className="mt-4 font-mono text-sm text-muted">Última actualización: {UPDATED}</p>

          <div className="mt-10 space-y-10 leading-relaxed text-fg/90">
            <Section title="Qué es">
              <p>
                Es el programa con el que Impulso VE revisa, una vez al día, los calendarios públicos de algunas promotoras y
                federaciones deportivas de Venezuela para mantener actualizado nuestro calendario neutral de eventos. Se identifica
                con el User-Agent <code className="font-mono text-sm">ImpulsoVE-bot/1.0</code> (antes{' '}
                <code className="font-mono text-sm">RutaVE-bot</code>).
              </p>
            </Section>

            <Section title="Qué recoge y qué no">
              <ul className="list-disc space-y-2 pl-5">
                <li>Solo datos de hecho de cada evento: nombre, fecha, hora, lugar, distancias, precio de referencia y el enlace oficial.</li>
                <li>No copia descripciones largas, fotos ni logos, y no recoge datos de participantes ni resultados.</li>
                <li>No inicia sesión ni toca páginas de inscripción, carrito o pago. Nunca intenta saltar captchas ni bloqueos.</li>
                <li>Nada se publica de forma automática: una persona del equipo revisa cada evento antes de mostrarlo.</li>
                <li>Cada evento enlaza a la página oficial del organizador. No vendemos inscripciones.</li>
              </ul>
            </Section>

            <Section title="Cómo se comporta">
              <ul className="list-disc space-y-2 pl-5">
                <li>Respeta el archivo <code className="font-mono text-sm">robots.txt</code> de cada sitio antes de cualquier otra petición.</li>
                <li>Hace como máximo una petición por segundo a cada sitio y pocas decenas al día en total.</li>
                <li>Si un sitio falla, no reintenta: vuelve a intentarlo al día siguiente.</li>
              </ul>
            </Section>

            <Section title="Cómo limitarlo o bloquearlo">
              <p>Puedes indicarle qué no visitar desde tu <code className="font-mono text-sm">robots.txt</code>. Por ejemplo, para bloquearlo por completo:</p>
              <pre className="mt-3 overflow-x-auto rounded-xl border border-outline bg-lowest p-4 font-mono text-sm">
                {'User-agent: ImpulsoVE-bot\nDisallow: /'}
              </pre>
              <p className="mt-3">También puedes escribirnos y lo desactivamos para tu sitio el mismo día.</p>
            </Section>

            <Section title="Corregir o retirar un evento" id="retiro">
              <p>
                Si organizas un evento publicado en Impulso VE y quieres corregir un dato o que lo retiremos, escríbenos a {contact}{' '}
                indicando el nombre del evento. Si quieres publicar tus eventos tú mismo, usa{' '}
                <Link href="/#publicar" className="text-primary underline underline-offset-2">Publica tu evento</Link>.
              </p>
            </Section>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}

function Section({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 space-y-3">
      <h2 className="font-display text-2xl font-bold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}
