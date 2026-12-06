import {
  formatLongDate,
  formatShortDate,
  formatTime,
  getSport,
  googleMapsEmbedUrl,
  priceSummary,
  racePriceLabel,
  racesLabel,
  registrationTarget,
  SURFACE_LABELS,
  type EditionCardRow,
  type SurfaceType,
  APPROXIMATE_PLACE_NOTE,
  isApproximatePlace,
} from '@impulsove/shared';
import { AtSign, BadgeCheck, Ban, CalendarDays, CalendarPlus, ExternalLink, MapPin, Navigation, Share2, Trophy } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { SiteFooter, StoreButtons } from '@/components/site/SiteChrome';
import { Badge, buttonClasses, Card, Container, Countdown, CountdownLabel, FeaturedBadge, FreeBadge, Glow, Logo, Skeleton, SportBadge, SportCover, VerifiedLabel } from '@/components/ui';
import { getEditionBySlug } from '@/lib/data';
import { contactEmail, siteUrl } from '@/lib/env';

type Params = { params: Promise<{ slug: string }> };

// Datos en vivo en cada visita (sin prerender): lo aprobado en el panel se ve al instante.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const e = await getEditionBySlug(slug).catch(() => null);
  if (!e) return { title: 'Evento no encontrado', robots: { index: false } };
  const place = [e.venue_name, e.city].filter(Boolean).join(', ');
  const price = priceSummary(e);
  const description = `${formatLongDate(e.starts_at)} · ${formatTime(e.starts_at)}${place ? ` · ${place}` : ''}${e.races.length ? ` · ${racesLabel(e.races)}` : ''}${price ? ` · ${price}` : ''}. Detalles e inscripción oficial en Impulso VE.`;
  return {
    title: `${e.title} — ${formatShortDate(e.starts_at)}${e.city ? `, ${e.city}` : ''}`,
    description,
    alternates: { canonical: `/e/${e.slug}` },
    openGraph: { type: 'article', title: e.title, description, url: `/e/${e.slug}`, locale: 'es_VE', siteName: 'Impulso VE' },
    twitter: { card: 'summary_large_image', title: e.title, description },
    robots: e.status === 'cancelled' ? { index: false } : undefined,
  };
}

/** Ficha pública compartible. El `await params` vive dentro de Suspense (App Shell instantáneo). */
export default function EditionPage(props: Params) {
  return (
    <>
      <header className="glass sticky top-0 z-40 border-b border-outline/60">
        <Container className="flex h-16 items-center justify-between gap-3">
          <Link href="/" aria-label="Impulso VE, inicio">
            <Logo />
          </Link>
          <Link href="/#beta" className={buttonClasses('primary', 'md')}>
            Avísame al lanzar
          </Link>
        </Container>
      </header>
      <main className="relative overflow-x-clip pb-10">
        <Suspense fallback={<DetailSkeleton />}>
          <EditionDetail params={props.params} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function EditionDetail({ params }: Params) {
  const { slug } = await params;
  const e = await getEditionBySlug(slug);
  if (!e) notFound();

  const sport = getSport(e.sport_slug);
  // La superficie solo se muestra si aporta algo: "Trail" junto al deporte "Trail" es redundante.
  const surfaceLabel = e.surface_type ? (SURFACE_LABELS[e.surface_type as SurfaceType] ?? e.surface_type) : null;
  const target = registrationTarget(e);
  const cancelled = e.status === 'cancelled';
  const go = (a: string) => `/go/${encodeURIComponent(e.slug)}?a=${a}`;
  const place = [e.venue_address ?? e.venue_name, e.city, e.state].filter(Boolean).join(' · ');
  // Vista previa del mapa: por coordenadas si las hay; si no, por nombre del lugar + ciudad.
  const mapEmbed = googleMapsEmbedUrl({
    lat: e.lat,
    lng: e.lng,
    query: [e.venue_name, e.venue_address, e.city, e.state, 'Venezuela'].filter(Boolean).join(', '),
  });

  return (
    <>
      <JsonLd edition={e} />
      <section className="relative">
        <SportCover sportSlug={e.sport_slug} seed={e.slug} imageUrl={e.cover_image_url} alt={e.title} scrim="fade" className="h-[46vh] max-h-[460px] min-h-[300px]">
          <Container className="flex h-full flex-col justify-end gap-4 pb-10">
            <div className="flex flex-wrap gap-2">
              <SportBadge slug={e.sport_slug} appearance="solid" />
              {surfaceLabel && surfaceLabel.toLowerCase() !== sport.name.toLowerCase() ? <Badge color="#F5F6F7" appearance="glass">{surfaceLabel}</Badge> : null}
              {e.is_featured ? <FeaturedBadge /> : null}
              {e.is_free ? <FreeBadge /> : null}
              {!cancelled ? <CountdownLabel startsAt={e.starts_at} fallback={formatShortDate(e.starts_at)} appearance="glass" /> : null}
            </div>
            <h1 className="max-w-4xl font-display text-4xl leading-[0.95] font-extrabold tracking-[-0.03em] text-balance sm:text-6xl">{e.title}</h1>
          </Container>
        </SportCover>
      </section>

      <Container className="relative grid gap-8 pt-8 lg:grid-cols-[1fr_380px]">
        <Glow color={sport.color} className="-top-20 left-0 h-80 w-[600px]" intensity={0.1} />
        <div className="relative space-y-6">
          {cancelled ? (
            <Card className="flex items-center gap-3 border-error/50 p-5">
              <Ban className="shrink-0 text-error" aria-hidden />
              <p>El organizador canceló esta edición. Confirma en sus canales oficiales antes de viajar.</p>
            </Card>
          ) : null}

          <InfoRow icon={<CalendarDays size={20} aria-hidden />} label="Fecha y hora">
            <p className="font-display text-lg font-bold">{formatLongDate(e.starts_at)}</p>
            <p className="font-mono text-sm text-muted tabular">{formatTime(e.starts_at)} · hora de Venezuela</p>
            {!cancelled ? (
              <a href={go('calendar')} target="_blank" rel="nofollow noopener" className={buttonClasses('surface', 'md', 'mt-3')}>
                <CalendarPlus size={16} aria-hidden /> Guardar en Google Calendar
              </a>
            ) : null}
          </InfoRow>

          {e.venue_name || e.city ? (
            <InfoRow icon={<MapPin size={20} aria-hidden />} label="Punto de salida">
              <p className="font-display text-lg font-bold">{e.venue_name}</p>
              <p className="text-sm text-muted">{place}</p>
              {isApproximatePlace(e.venue_name, e.city) ? <p className="mt-1 text-xs text-muted">{APPROXIMATE_PLACE_NOTE}</p> : null}
              {mapEmbed ? (
                <iframe
                  src={mapEmbed}
                  title={`Mapa: ${e.venue_name ?? e.city ?? e.title}`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="mt-3 aspect-[16/9] w-full rounded-2xl border border-outline bg-lowest"
                />
              ) : null}
              <a href={go('maps')} target="_blank" rel="nofollow noopener" className={buttonClasses('surface', 'md', 'mt-3')}>
                <Navigation size={16} aria-hidden /> Cómo llegar (Google Maps)
              </a>
            </InfoRow>
          ) : null}

          {e.organizer_name ? (
            <InfoRow icon={<Trophy size={20} aria-hidden />} label="Organizador">
              <p className="flex items-center gap-1.5 font-display text-lg font-bold">
                {e.organizer_name}
                {e.organizer_verified ? <BadgeCheck size={18} className="text-secondary" aria-label="Organizador verificado" /> : null}
              </p>
              {e.organizer_instagram ? (
                <a href={go('instagram')} target="_blank" rel="nofollow noopener" className="mt-1 inline-flex items-center gap-1 font-display text-sm font-bold text-primary hover:underline">
                  <AtSign size={14} aria-hidden /> {e.organizer_instagram} <ExternalLink size={12} aria-hidden />
                </a>
              ) : null}
            </InfoRow>
          ) : null}

          {e.description ? (
            <div className="space-y-2 pt-2">
              <h2 className="font-display text-xl font-bold">Sobre el evento</h2>
              <p className="text-lg leading-relaxed text-muted">{e.description}</p>
            </div>
          ) : null}

          <p className="flex items-center gap-2 text-sm text-muted">
            <BadgeCheck size={16} aria-hidden /> <VerifiedLabel at={e.last_verified_at} /> en los canales oficiales del organizador.
          </p>
          <p className="text-sm text-muted">
            ¿Eres el organizador?{' '}
            <a
              href={contactEmail ? `mailto:${contactEmail}?subject=${encodeURIComponent(`Corregir o retirar: ${e.title}`)}` : '/bot#retiro'}
              className="font-semibold text-primary underline-offset-2 hover:underline"
            >
              Corrige o retira este evento
            </a>
          </p>
        </div>

        {/* Columna de acción (sticky en desktop) */}
        <aside className="relative space-y-4 lg:sticky lg:top-24 lg:self-start">
          {!cancelled ? (
            <Card className="space-y-3 p-5">
              <p className="font-display text-xs font-bold tracking-widest text-primary uppercase">Cuenta regresiva</p>
              <Countdown startsAt={e.starts_at} size="md" />
            </Card>
          ) : null}
          {e.races.length ? (
            <Card className="space-y-3 p-5">
              <p className="font-display text-xs font-bold tracking-widest text-muted uppercase">Distancias</p>
              <ul className="grid grid-cols-2 gap-2">
                {e.races.map((r) => (
                  <li key={r.id} className="rounded-xl border border-outline bg-lowest p-3">
                    <p className="font-mono text-xl font-semibold">{r.label}</p>
                    <p className={`font-mono text-sm ${r.is_free ? 'text-secondary' : 'text-primary'}`}>{racePriceLabel(r)}</p>
                    {r.price_notes ? <p className="mt-1 text-xs text-muted">{r.price_notes}</p> : null}
                  </li>
                ))}
              </ul>
              {!e.is_free ? <p className="text-xs text-muted">Precios referenciales en USD; el pago se hace con el organizador (ref. tasa BCV).</p> : null}
            </Card>
          ) : null}
          <div className="space-y-2">
            {target ? (
              <a href={go('register')} target="_blank" rel="nofollow noopener" className={buttonClasses(cancelled ? 'surface' : 'primary', 'lg', 'w-full')}>
                {target.label === 'Inscribirme / Más info' ? 'Ir a inscripción oficial' : target.label} <ExternalLink size={16} aria-hidden />
              </a>
            ) : null}
            <a href={go('whatsapp')} target="_blank" rel="nofollow noopener" className={buttonClasses('whatsapp', 'lg', 'w-full')}>
              <Share2 size={18} aria-hidden /> Compartir por WhatsApp
            </a>
          </div>
          <Card className="space-y-3 p-5">
            <p className="font-display font-bold">Todos los eventos deportivos de Venezuela en tu teléfono</p>
            <p className="text-sm text-muted">Descarga Impulso VE para filtrar por ciudad, guardar tus eventos y recibir alertas.</p>
            <StoreButtons />
          </Card>
        </aside>
      </Container>
    </>
  );
}

function InfoRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <Card className="flex gap-4 p-5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="font-display text-[11px] font-bold tracking-widest text-muted uppercase">{label}</p>
        {children}
      </div>
    </Card>
  );
}

function DetailSkeleton() {
  return (
    <div aria-label="Cargando evento">
      <Skeleton className="h-[46vh] max-h-[460px] min-h-[300px] w-full rounded-none" />
      <Container className="grid gap-8 pt-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
        <Skeleton className="h-72 w-full" />
      </Container>
    </div>
  );
}

/** Datos estructurados schema.org/SportsEvent para resultados enriquecidos en Google. */
function JsonLd({ edition: e }: { edition: EditionCardRow }) {
  const url = `${siteUrl()}/e/${e.slug}`;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'SportsEvent',
    name: e.title,
    startDate: e.starts_at,
    ...(e.ends_at ? { endDate: e.ends_at } : {}),
    eventStatus: e.status === 'cancelled' ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    sport: getSport(e.sport_slug).name,
    description: e.description ?? undefined,
    url,
    image: [`${url}/opengraph-image`],
    location: {
      '@type': 'Place',
      name: e.venue_name ?? e.city ?? 'Venezuela',
      address: { '@type': 'PostalAddress', addressLocality: e.city ?? undefined, addressRegion: e.state ?? undefined, addressCountry: 'VE' },
      ...(e.lat != null && e.lng != null ? { geo: { '@type': 'GeoCoordinates', latitude: e.lat, longitude: e.lng } } : {}),
    },
    ...(e.organizer_name ? { organizer: { '@type': 'Organization', name: e.organizer_name, url: e.organizer_website ?? undefined } } : {}),
    offers: e.races
      .filter((r) => r.price_usd != null || r.is_free)
      .map((r) => ({
        '@type': 'Offer',
        name: r.label,
        price: r.is_free ? 0 : r.price_usd,
        priceCurrency: 'USD',
        url: e.registration_url ?? url,
        availability: 'https://schema.org/InStock',
      })),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
