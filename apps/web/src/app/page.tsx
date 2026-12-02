import { formatShortDate, hexToRgba, SPORT_LIST, type EditionCardRow } from '@impulsove/shared';
import { BarChart3, BellRing, CalendarRange, CalendarX2, Check, MapPinned, MessageCircle, Timer, Users } from 'lucide-react';
import type { Metadata } from 'next';
import { EventsExplorer } from '@/components/site/EventsExplorer';
import { PhoneMockup } from '@/components/site/PhoneMockup';
import { PublishForm } from '@/components/site/PublishForm';
import { SiteFooter, SiteHeader, StoreButtons } from '@/components/site/SiteChrome';
import { WaitlistForm } from '@/components/site/WaitlistForm';
import { Card, Container, Countdown, CountUp, Glow, SectionLabel, SportCover, SportGlyph } from '@/components/ui';
import { getStats, getUpcomingEditions } from '@/lib/data';

// Datos en vivo en cada visita (sin prerender): lo aprobado en el panel se ve al instante.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

// Mensaje ilustrativo: evento y enlace ficticios (el dominio .example nunca resuelve), para que la
// landing no muestre un evento real que luego quede vencido.
const WHATSAPP_SAMPLE = `🏃 *Carrera de Ejemplo* (5K · Caminata 5K)
📅 Sábado · 7:00 a.m.
📍 Parque de Ejemplo, Caracas
💰 $10

Ver detalles e inscripción aquí:
https://impulso.example/e/carrera-de-ejemplo`;

export default async function Home() {
  const [upcoming, stats] = await Promise.all([getUpcomingEditions(9).catch(() => []), getStats().catch(() => null)]);
  const first = upcoming[0];

  return (
    <>
      <SiteHeader />
      <main className="relative overflow-x-clip">
        {/* HERO */}
        <section className="relative">
          <Glow className="-top-48 left-1/2 h-[640px] w-[1100px] -translate-x-1/2" intensity={0.16} />
          <div aria-hidden className="grain pointer-events-none absolute inset-0 opacity-40" />
          <div aria-hidden className="speed-lines pointer-events-none absolute inset-0" />
          <Container className="relative grid grid-cols-1 items-center gap-14 pt-10 pb-20 lg:grid-cols-[1.15fr_0.85fr] lg:pt-20">
            <div className="min-w-0 space-y-7 text-center lg:text-left">
              <div className="rise" style={{ ['--rv-delay' as string]: '0ms' }}>
                <SectionLabel>Tu próximo impulso · 100 % gratis</SectionLabel>
              </div>
              <h1
                className="rise font-display text-[44px] leading-[0.95] font-extrabold tracking-[-0.035em] text-balance sm:text-6xl lg:text-7xl"
                style={{ ['--rv-delay' as string]: '120ms' }}
              >
                Todos los eventos deportivos de Venezuela <span className="text-primary">en una sola app.</span>
              </h1>
              <p className="rise mx-auto max-w-xl text-lg text-muted lg:mx-0" style={{ ['--rv-delay' as string]: '260ms' }}>
                Deja de depender del algoritmo de Instagram. Filtra por ciudad, deporte o distancia, agenda tus eventos deportivos y compártelos por WhatsApp.
              </p>
              <div id="beta" className="rise mx-auto max-w-md scroll-mt-24 lg:mx-0" style={{ ['--rv-delay' as string]: '400ms' }}>
                <WaitlistForm />
              </div>
            </div>
            <div className="relative flex min-w-0 flex-col items-center gap-5 lg:items-end">
              <Glow className="top-10 left-1/2 h-[520px] w-[420px] -translate-x-1/2" intensity={0.22} />
              <div className="animate-[rv-slide-in_1s_var(--ease-surface)_200ms_backwards]">
                <PhoneMockup editions={upcoming} />
              </div>
              {first ? (
                // En el flujo, justo debajo del teléfono: visible en móvil y nunca tapa el mockup ni el texto.
                // Tarjeta quieta (sin rotar ni flotar: el texto se mantiene nítido); el movimiento
                // lo pone el contador en vivo y el brillo del borde.
                <div className="rise relative w-full max-w-[300px]" style={{ ['--rv-delay' as string]: '900ms' }}>
                  <a
                    href={`/e/${first.slug}`}
                    className="card glass relative block space-y-2.5 overflow-hidden rounded-2xl px-4 py-3 shadow-2xl transition-colors"
                    style={{ borderColor: first.sport_color, boxShadow: `0 0 0 1px ${first.sport_color}, 0 0 30px ${hexToRgba(first.sport_color, 0.35)}` }}
                  >
                    <p className="flex items-center gap-2 font-mono text-[11px] tracking-wider text-muted uppercase">
                      <span className="relative h-2 w-2" aria-hidden>
                        <span className="absolute inset-0 animate-ping rounded-full" style={{ backgroundColor: first.sport_color }} />
                        <span className="absolute inset-0 rounded-full" style={{ backgroundColor: first.sport_color }} />
                      </span>
                      Próxima salida · {formatShortDate(first.starts_at)}
                    </p>
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: hexToRgba(first.sport_color, 0.2) }}
                      >
                        <SportGlyph slug={first.sport_slug} size={24} color={first.sport_color} />
                      </span>
                      <p className="line-clamp-2 font-display text-sm leading-snug font-bold">{first.title}</p>
                    </div>
                    <Countdown startsAt={first.starts_at} size="md" />
                  </a>
                </div>
              ) : null}
            </div>
          </Container>
        </section>

        {/* CINTA DE DEPORTES */}
        <div aria-hidden className="overflow-hidden border-t border-outline/60 py-4">
          <div className="marquee-track flex w-max gap-3 pr-3">
            {/* 2 mitades idénticas × 4 copias: cada mitad (~3500 px) cubre incluso pantallas ultra anchas,
                así al desplazar -50 % nunca queda un hueco a la derecha. */}
            {Array.from({ length: 8 }, (_, copy) => copy).flatMap((copy) =>
              SPORT_LIST.map((s) => (
                <span
                  key={`${copy}-${s.slug}`}
                  className="flex items-center gap-2 rounded-full border border-outline bg-surface px-4 py-2 font-display text-sm font-bold whitespace-nowrap"
                >
                  <SportGlyph slug={s.slug} size={16} color={s.color} /> {s.name}
                </span>
              )),
            )}
          </div>
        </div>

        {/* CIFRAS REALES (cuentan desde 0 al entrar en pantalla) */}
        {stats && stats.events > 0 ? (
          <section aria-label="Impulso VE en cifras" className="border-y border-outline/60 bg-lowest/60">
            <Container className="grid grid-cols-3 divide-x divide-outline/60">
              {(
                [
                  [stats.events, 'eventos próximos'],
                  [stats.free, 'eventos gratis'],
                  [stats.cities, 'ciudades'],
                ] as const
              ).map(([n, label]) => (
                <div key={label} className="px-2 py-8 text-center sm:py-10">
                  <p className="font-mono text-4xl font-semibold tracking-tight tabular sm:text-5xl">
                    <CountUp value={n} />
                  </p>
                  <p className="mt-1 font-display text-xs font-bold tracking-widest text-muted uppercase">{label}</p>
                </div>
              ))}
            </Container>
          </section>
        ) : null}

        {/* CÓMO FUNCIONA — BENTO */}
        <section id="como-funciona" className="scroll-mt-20 py-24">
          <Container>
            <div className="reveal max-w-2xl space-y-3 max-md:mx-auto max-md:text-center">
              <SectionLabel>Cómo funciona</SectionLabel>
              <h2 className="font-display text-4xl leading-none font-extrabold tracking-[-0.03em] sm:text-5xl">
                Un calendario neutral para todo el deporte en Venezuela.
              </h2>
            </div>
            <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-6">
              <Card interactive className="reveal p-6 md:col-span-4">
                <Feature icon={<CalendarRange size={20} />} title="Calendario neutral" body="Running, trail, Hyrox, ciclismo, triatlón, natación y más deportes, de todos los organizadores y ordenados por fecha. Los eventos pasados se ocultan solos." />
                <ul className="mt-6 divide-y divide-outline/60 rounded-xl border border-outline/60 bg-lowest">
                  {upcoming.slice(0, 3).map((e, i) => (
                    <MiniRow key={e.id} edition={e} live={i === 0} />
                  ))}
                </ul>
              </Card>
              <Card interactive className="reveal relative overflow-hidden p-6 md:col-span-2">
                <Glow color="#C8F135" className="-right-16 -bottom-16 h-56 w-56" intensity={0.18} />
                <Feature icon={<Users size={20} />} accent="secondary" title="Eventos deportivos gratis" body="Run clubs, entrenos grupales y eventos sin costo, con día, hora y punto de encuentro. Muévete acompañado y a tu ritmo." />
                <div className="mt-8 flex items-end gap-3">
                  <p className="font-mono text-5xl font-semibold text-secondary tabular">$0</p>
                  <p className="pb-1.5 font-mono text-xs leading-snug text-muted">para participar,<br />filtra por «Gratis»</p>
                </div>
              </Card>
              <Card interactive className="reveal p-6 md:col-span-2">
                <Feature icon={<BellRing size={20} />} title="Alertas de tu ciudad" body="Te avisamos cuando abren inscripciones de los deportes que te importan. Sin crear cuenta." />
              </Card>
              <Card interactive className="reveal p-6 md:col-span-2">
                <Feature icon={<MessageCircle size={20} />} accent="whatsapp" title="Listo para WhatsApp" body="Cada evento se comparte con una tarjeta limpia para tu grupo." />
                <pre className="mt-5 rounded-xl rounded-tl-sm bg-[#103a2b] p-3 font-sans text-xs leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap text-[#e7f8ee]">
                  {WHATSAPP_SAMPLE}
                </pre>
              </Card>
              <Card interactive className="reveal overflow-hidden md:col-span-2">
                <SportCover sportSlug="trail" seed="mapa-rutave" scrim="strong" className="h-full min-h-56">
                  <div className="flex h-full flex-col justify-end p-6">
                    <Feature icon={<MapPinned size={20} />} title="Mapa y cómo llegar" body="Pines por deporte, Google Maps y Waze a un toque." />
                  </div>
                </SportCover>
              </Card>
              <Card interactive className="reveal p-6 md:col-span-3">
                <Feature icon={<Timer size={20} />} title="Cuenta regresiva" body="Guarda tus eventos en el teléfono y mira cuánto falta para el próximo. Sin registro." />
              </Card>
              <Card interactive className="reveal p-6 md:col-span-3">
                <Feature icon={<Check size={20} />} title="Inscripción oficial" body="No vendemos inscripciones: te llevamos directo a la página oficial de cada organizador, con la fecha de última verificación visible." />
              </Card>
            </div>
          </Container>
        </section>

        {/* PRÓXIMAS CARRERAS (enlaces internos a fichas públicas) */}
        {upcoming.length > 0 ? (
          <section id="proximos" className="scroll-mt-20 py-12">
            <Container>
              <div className="reveal flex flex-wrap items-end justify-between gap-4 max-md:flex-col max-md:items-center max-md:text-center">
                <div className="space-y-3">
                  <SectionLabel>Próximos eventos</SectionLabel>
                  <h2 className="font-display text-4xl leading-none font-extrabold tracking-[-0.03em]">Lo que viene en Venezuela</h2>
                </div>
                <StoreButtons />
              </div>
              <EventsExplorer editions={upcoming} />
            </Container>
          </section>
        ) : null}

        {/* ORGANIZADORES */}
        <section id="publicar" className="relative scroll-mt-20 py-24">
          <Glow className="top-20 -left-40 h-[500px] w-[600px]" intensity={0.1} />
          <Container className="relative grid grid-cols-1 gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="reveal min-w-0 space-y-6 max-lg:text-center lg:sticky lg:top-24 lg:self-start">
              <SectionLabel>Para organizadores</SectionLabel>
              <h2 className="font-display text-4xl leading-none font-extrabold tracking-[-0.03em] sm:text-5xl">
                ¿Organizas eventos deportivos o lideras un club?
              </h2>
              <p className="text-lg text-muted">Publica tu evento gratis en Impulso VE y llega a deportistas de todo el país.</p>
              <ul className="mx-auto max-w-md space-y-4 text-left lg:mx-0">
                <Benefit icon={<CalendarX2 size={18} />} title="Evita choques de fecha" body="Revisa qué otros eventos hay en tu ciudad ese fin de semana antes de anunciar." />
                <Benefit icon={<BarChart3 size={18} />} title="Mide el interés real" body="Contamos los clics a tu enlace de inscripción, guardados y compartidos." />
                <Benefit icon={<Check size={18} />} title="Tus inscripciones siguen siendo tuyas" body="Enlazamos a tu plataforma (web, WhatsApp o Instagram). No cobramos comisión." />
              </ul>
            </div>
            <div className="reveal min-w-0">
              <PublishForm />
            </div>
          </Container>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function Feature({ icon, title, body, accent = 'primary' }: { icon: React.ReactNode; title: string; body: string; accent?: 'primary' | 'secondary' | 'whatsapp' }) {
  const color = accent === 'secondary' ? 'text-secondary bg-secondary/10' : accent === 'whatsapp' ? 'text-whatsapp bg-whatsapp/10' : 'text-primary bg-primary/10';
  return (
    <div className="relative space-y-3">
      <span
        className={`inline-flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 ease-(--ease-surface) group-hover/card:scale-110 group-hover/card:-rotate-6 ${color}`}
        aria-hidden
      >
        {icon}
      </span>
      <h3 className="font-display text-xl font-bold tracking-tight">{title}</h3>
      <p className="text-sm text-muted">{body}</p>
    </div>
  );
}

function Benefit({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <li className="flex gap-4">
      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary" aria-hidden>{icon}</span>
      <div>
        <p className="font-display font-bold">{title}</p>
        <p className="text-sm text-muted">{body}</p>
      </div>
    </li>
  );
}

function MiniRow({ edition: e, live }: { edition: EditionCardRow; live?: boolean }) {
  return (
    <li>
      <a href={`/e/${e.slug}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-fg/[0.03]">
        <span className="relative h-2 w-2 shrink-0" aria-hidden>
          {live ? <span className="absolute inset-0 animate-ping rounded-full" style={{ backgroundColor: e.sport_color }} /> : null}
          <span className="absolute inset-0 rounded-full" style={{ backgroundColor: e.sport_color }} />
        </span>
        <span className="w-16 shrink-0 font-mono text-xs text-muted">{formatShortDate(e.starts_at).slice(4)}</span>
        <span className="flex-1 truncate font-display text-sm font-bold">{e.title}</span>
        <span className="hidden font-mono text-xs text-muted sm:inline">{e.city}</span>
      </a>
    </li>
  );
}
