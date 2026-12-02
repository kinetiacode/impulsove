import { KINETIA_URL } from '@impulsove/shared';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { Container, SectionLabel } from '@/components/ui';
import { contactEmail } from '@/lib/env';

export const metadata: Metadata = {
  title: 'Política de Privacidad',
  description: 'Qué datos usa Impulso VE, para qué y cómo puedes pedir que los borremos.',
  alternates: { canonical: '/privacidad' },
};

const UPDATED = '22 de noviembre de 2026';

/**
 * Política de privacidad (requisito de Google Play y App Store). Refleja lo que la app hace
 * realmente: sin cuentas, favoritos locales, push anónimo por dispositivo, analítica de clics
 * sin datos personales.
 */
export default function PrivacyPage() {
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
          <SectionLabel>Legal</SectionLabel>
          <h1 className="mt-4 font-display text-5xl leading-none font-extrabold tracking-[-0.03em]">Política de Privacidad</h1>
          <p className="mt-4 font-mono text-sm text-muted">Última actualización: {UPDATED}</p>

          <div className="mt-10 space-y-10 leading-relaxed text-fg/90">
            <Section title="En resumen">
              <ul className="list-disc space-y-2 pl-5">
                <li>Impulso VE no requiere crear una cuenta ni iniciar sesión.</li>
                <li>Tus eventos guardados y preferencias se quedan <strong>en tu teléfono</strong>.</li>
                <li>No vendemos tus datos ni procesamos pagos o inscripciones: cada inscripción se hace en la página oficial del organizador.</li>
                <li>Solo pedimos tu correo si te unes voluntariamente a la lista de espera o publicas un evento.</li>
              </ul>
            </Section>

            <Section title="1. Quién es responsable">
              <p>
                Impulso VE es una aplicación diseñada y desarrollada por Kinetia ({contact}). Para cualquier consulta sobre tus datos
                puedes escribirnos a {contact}.
              </p>
            </Section>

            <Section title="2. Qué datos usamos y para qué">
              <Table
                rows={[
                  ['Lista de espera (web)', 'Correo, tipo de teléfono (iPhone o Android), ciudad opcional y el país desde donde te inscribes (detectado automáticamente; no guardamos tu dirección IP).', 'Avisarte del lanzamiento y decidir en qué plataformas publicar primero.'],
                  ['Publicar un evento o sugerencia', 'Datos del evento y el contacto que nos dejes (correo o WhatsApp).', 'Verificar la información con el organizador antes de publicarla.'],
                  ['Reportar un error (app)', 'El mensaje y, si lo deseas, un contacto.', 'Corregir la información del evento.'],
                  ['Notificaciones push (app, opcional)', 'Un identificador aleatorio del dispositivo, el token de notificaciones, la ciudad y los deportes que elegiste.', 'Enviarte alertas de eventos de tu ciudad y deportes. No está asociado a tu nombre ni a tu correo.'],
                  ['Analítica de uso', 'Clics agregados en botones como "Inscribirme", "Compartir", "Cómo llegar" o "Agendar", con la plataforma (Android, iOS o web).', 'Medir el interés por cada evento y mostrar estadísticas a los organizadores. No incluye datos personales.'],
                ]}
              />
            </Section>

            <Section title="3. Datos que se quedan en tu teléfono">
              <p>
                Tus eventos guardados (“Mis Eventos”), la ciudad, los deportes favoritos y el tema visual se guardan únicamente en
                el almacenamiento local de tu dispositivo. Si desinstalas la app, se borran.
              </p>
            </Section>

            <Section title="4. Permisos del teléfono">
              <ul className="list-disc space-y-2 pl-5">
                <li><strong>Calendario:</strong> solo cuando tocas “Guardar en mi calendario”, para crear el evento con sus recordatorios. No leemos tus otros eventos.</li>
                <li><strong>Ubicación:</strong> solo cuando tocas “Centrar en mi ubicación” en el mapa. No la guardamos ni la enviamos a nuestros servidores.</li>
                <li><strong>Notificaciones:</strong> solo si las activas. Puedes desactivarlas en Ajustes de la app o del teléfono.</li>
              </ul>
            </Section>

            <Section title="5. Con quién compartimos datos">
              <p>No vendemos ni alquilamos datos. Usamos proveedores que procesan datos en nuestro nombre:</p>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li><strong>Supabase</strong> — base de datos y almacenamiento.</li>
                <li><strong>Expo (EAS)</strong> — entrega de notificaciones push.</li>
                <li><strong>Resend</strong> — envío del correo de confirmación de la lista de espera.</li>
                <li><strong>Proveedor de hosting de la web</strong> — servir este sitio.</li>
              </ul>
              <p className="mt-3">
                Cuando abres enlaces externos (página de inscripción del organizador, Instagram, WhatsApp, Google Maps, Waze o
                Google Calendar), esos servicios aplican sus propias políticas de privacidad.
              </p>
            </Section>

            <Section title="6. Cuánto tiempo los conservamos">
              <ul className="list-disc space-y-2 pl-5">
                <li>Lista de espera: hasta el lanzamiento y 12 meses después, o hasta que pidas la baja.</li>
                <li>Publicaciones y reportes: mientras sean útiles para mantener el calendario actualizado.</li>
                <li>Tokens de notificaciones: mientras las tengas activas; se eliminan si el token deja de ser válido.</li>
                <li>Analítica de clics: se conserva de forma agregada y sin datos personales.</li>
              </ul>
            </Section>

            <Section title="7. Tus derechos">
              <p>
                Puedes pedir acceso, corrección o eliminación de los datos asociados a tu correo o contacto escribiendo a {contact}.
                Para dejar de recibir notificaciones, desactívalas en Ajustes. Para borrar los datos locales, desinstala la app.
              </p>
            </Section>

            <Section title="8. Menores de edad">
              <p>Impulso VE no está dirigida a menores de 13 años y no recopilamos datos de ellos de forma intencional.</p>
            </Section>

            <Section title="9. Cookies">
              <p>Este sitio no usa cookies de publicidad ni de seguimiento de terceros.</p>
            </Section>

            <Section title="10. Cambios">
              <p>Si cambiamos esta política, actualizaremos la fecha de arriba y, si el cambio es importante, lo avisaremos en la app.</p>
            </Section>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-2xl font-bold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function Table({ rows }: { rows: [string, string, string][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-outline">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="bg-surface font-display text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="p-3">Cuándo</th>
            <th className="p-3">Qué datos</th>
            <th className="p-3">Para qué</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-outline">
          {rows.map(([when, what, why]) => (
            <tr key={when} className="align-top">
              <td className="p-3 font-semibold">{when}</td>
              <td className="p-3 text-muted">{what}</td>
              <td className="p-3 text-muted">{why}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
