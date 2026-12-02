import { buildWhatsAppShareMessage, formatShortDate, groupedSports, type EditionCardRow } from '@rutave/shared';
import { BarChart3, BellRing, CalendarRange, CalendarX2, Check, MapPinned, MessageCircle, Timer, Users } from 'lucide-react';
import type { Metadata } from 'next';
import { EventTile } from '@/components/site/EventTile';
import { PhoneMockup } from '@/components/site/PhoneMockup';
import { PublishForm } from '@/components/site/PublishForm';
import { SiteFooter, SiteHeader, StoreButtons } from '@/components/site/SiteChrome';
import { WaitlistForm } from '@/components/site/WaitlistForm';
import { Card, Container, Glow, SectionLabel, SportCover, SportGlyph } from '@/components/ui';
import { pickDiverse } from '@/lib/diverse';
import { getStats, getUpcomingEditions } from '@/lib/data';
import { siteUrl } from '@/lib/env';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default async function Home() {
  const [upcoming, stats] = await Promise.all([getUpcomingEditions(60).catch(() => []), getStats().catch(() => null)]);
  const mix = pickDiverse(upcoming, 6);
  const first = mix[0];

  return (
    <>
      <SiteHeader />
      <main className="relative overflow-x-clip">
        {/* HERO */}
        <section className="relative">
          <Glow className="-top-48 left-1/2 h-[640px] w-[1100px] -translate-x-1/2" intensity={0.16} />
          <div aria-hidden className="grain pointer-events-none absolute inset-0 opacity-40" />
          <Container className="relative grid items-center gap-14 pt-14 pb-20 lg:grid-cols-[1.15fr_0.85fr] lg:pt-20">
            <div className="space-y-7">
              <SectionLabel index="00">100 % gratis · Venezuela</SectionLabel>
              <h1 className="font-display text-[44px] leading-[0.95] font-extrabold tracking-[-0.035em] text-balance sm:text-6xl lg:text-7xl">
                Todo el deporte de Venezuela <span className="text-primary">en una sola app.</span>
              </h1>
              <p className="max-w-xl text-lg text-muted">
                Carreras, partidos, torneos y grupos de todos los deportes. Deja de depender del algoritmo de Instagram: filtra por ciudad y deporte, agenda lo que te importa y compártelo por WhatsApp.
              </p>
              <div id="beta" className="max-w-md scroll-mt-24">
                <WaitlistForm />
              </div>
            </div>
            <div className="relative flex justify-center lg:justify-end">
              <Glow className="top-10 left-1/2 h-[520px] w-[420px] -translate-x-1/2" intensity={0.22} />
              <PhoneMockup editions={mix} />
              {first ? (
                <div className="absolute bottom-16 -left-2 hidden rotate-[-4deg] sm:block lg:-left-16">
                  <div className="card px-4 py-3 shadow-2xl">
                    <p className="font-mono text-[11px] text-muted">Tu próximo desafío</p>
                    <p className="font-display text-sm font-bold">{first.title}</p>
                    <p className="font-mono text-xs text-primary">{formatShortDate(first.starts_at)}</p>
                  </div>
                </div>
              ) : null}
            </div>
          </Container>
        </section>

        {/* CIFRAS REALES */}
        {stats && stats.events > 0 ? (
          <section aria-label="RutaVE en cifras" className="border-y border-outline/60 bg-lowest/60">
            <Container className="grid grid-cols-3 divide-x divide-outline/60">
              {[
                [stats.events, 'eventos próximos'],
                [stats.clubs, 'grupos gratis'],
                [stats.cities, 'ciudades'],
              ].map(([n, label]) => (
                <div key={label as string} className="px-2 py-8 text-center sm:py-10">
                  <p className="font-mono text-4xl font-semibold tracking-tight tabular sm:text-5xl">{n}</p>
                  <p className="mt-1 font-display text-xs font-bold tracking-widest text-muted uppercase">{label}</p>
                </div>
              ))}
            </Container>
          </section>
        ) : null}

        {/* TODOS LOS DEPORTES */}
        <section aria-label="Deportes en RutaVE" className="pt-20">
          <Container>
            <div className="reveal grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:items-start">
              <div className="space-y-3">
                <SectionLabel index="01">Todos los deportes</SectionLabel>
                <h2 className="font-display text-3xl leading-none font-extrabold tracking-[-0.03em] sm:text-4xl">
                  De la maratón al clásico del béisbol.
                </h2>
                <p className="text-muted">Carreras, ligas, torneos amateur y grupos gratis. Si se juega en Venezuela, debería estar aquí.</p>
              </div>
              <div className="space-y-5">
                {groupedSports().map((g) => (
                  <div key={g.category} className="space-y-2">
                    <p className="font-display text-[11px] font-bold tracking-widest text-muted uppercase">{g.label}</p>
                    <ul className="flex flex-wrap gap-2">
                      {g.sports.map((s) => (
                        <li
                          key={s.slug}
                          className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-display text-sm font-bold"
                          style={{ borderColor: s.color + '55', backgroundColor: s.color + '14' }}
                        >
                          <SportGlyph slug={s.slug} size={14} color={s.color} />
                          {s.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </Container>
        </section>

        {/* CÓMO FUNCIONA — BENTO */}
        <section id="como-funciona" className="scroll-mt-20 py-24">
          <Container>
            <div className="reveal max-w-2xl space-y-3">
              <SectionLabel index="02">Cómo funciona</SectionLabel>
              <h2 className="font-display text-4xl leading-none font-extrabold tracking-[-0.03em] sm:text-5xl">
                Un calendario neutral, hecho para el deporte venezolano.
              </h2>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-6">
              <Card className="reveal p-6 md:col-span-4">
                <Feature icon={<CalendarRange size={20} />} title="Un calendario para todo el deporte" body="Carreras, béisbol, fútbol, baloncesto, torneos y más, de todos los organizadores y ligas, ordenado por fecha. Lo que ya pasó se oculta solo." />
                <ul className="mt-6 divide-y divide-outline/60 rounded-xl border border-outline/60 bg-lowest">
                  {mix.slice(0, 3).map((e) => (
                    <MiniRow key={e.id} edition={e} />
                  ))}
                </ul>
              </Card>
              <Card className="reveal relative overflow-hidden p-6 md:col-span-2">
                <Glow color="#C8F135" className="-right-16 -bottom-16 h-56 w-56" intensity={0.18} />
                <Feature icon={<Users size={20} />} accent="secondary" title="Grupos gratis" body="Run clubs, pichangas, cancha libre, voleibol de playa y más: grupos semanales por día, hora y punto de encuentro." />
                <p className="mt-8 font-mono text-5xl font-semibold text-secondary tabular">$0</p>
              </Card>
              <Card className="reveal p-6 md:col-span-2">
                <Feature icon={<BellRing size={20} />} title="Alertas de tu ciudad" body="Te avisamos cuando abren inscripciones de los deportes que te importan. Sin crear cuenta." />
              </Card>
              <Card className="reveal p-6 md:col-span-2">
                <Feature icon={<MessageCircle size={20} />} accent="whatsapp" title="Listo para WhatsApp" body="Cada carrera se comparte con una tarjeta limpia para tu grupo." />
                {first ? (
                  <pre className="mt-5 rounded-xl rounded-tl-sm bg-[#103a2b] p-3 font-sans text-xs leading-relaxed whitespace-pre-wrap text-[#e7f8ee]">
                    {buildWhatsAppShareMessage(first, siteUrl())}
                  </pre>
                ) : null}
              </Card>
              <Card className="reveal overflow-hidden md:col-span-2">
                <SportCover sportSlug="trail" seed="mapa-rutave" scrim="strong" className="h-full min-h-56">
                  <div className="flex h-full flex-col justify-end p-6">
                    <Feature icon={<MapPinned size={20} />} title="Mapa y cómo llegar" body="Pines por deporte, Google Maps y Waze a un toque." />
                  </div>
                </SportCover>
              </Card>
              <Card className="reveal p-6 md:col-span-3">
                <Feature icon={<Timer size={20} />} title="Cuenta regresiva" body="Guarda tus carreras y partidos en el teléfono y mira cuánto falta para el próximo. Sin registro." />
              </Card>
              <Card className="reveal p-6 md:col-span-3">
                <Feature icon={<Check size={20} />} title="Inscripción oficial" body="No vendemos inscripciones: te llevamos directo a la página oficial de cada organizador, con la fecha de última verificación visible." />
              </Card>
            </div>
          </Container>
        </section>

        {/* PRÓXIMAS CARRERAS (enlaces internos a fichas públicas) */}
        {upcoming.length > 0 ? (
          <section id="proximos" className="scroll-mt-20 py-12">
            <Container>
              <div className="reveal flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-3">
                  <SectionLabel index="03">Próximos eventos</SectionLabel>
                  <h2 className="font-display text-4xl leading-none font-extrabold tracking-[-0.03em]">Lo que viene en Venezuela</h2>
                </div>
                <StoreButtons />
              </div>
              <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {mix.map((e) => (
                  <div key={e.id} className="reveal">
                    <EventTile edition={e} />
                  </div>
                ))}
              </div>
            </Container>
          </section>
        ) : null}

        {/* ORGANIZADORES */}
        <section id="publicar" className="relative scroll-mt-20 py-24">
          <Glow className="top-20 -left-40 h-[500px] w-[600px]" intensity={0.1} />
          <Container className="relative grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="reveal space-y-6 lg:sticky lg:top-24 lg:self-start">
              <SectionLabel index="04">Para organizadores</SectionLabel>
              <h2 className="font-display text-4xl leading-none font-extrabold tracking-[-0.03em] sm:text-5xl">
                ¿Organizas un evento, una liga o un grupo?
              </h2>
              <p className="text-lg text-muted">Publica tu carrera, torneo, partido o grupo gratis en RutaVE y llega a deportistas de todo el país.</p>
              <ul className="space-y-4">
                <Benefit icon={<CalendarX2 size={18} />} title="Evita choques de fecha" body="Revisa qué otros eventos hay en tu ciudad ese fin de semana antes de anunciar." />
                <Benefit icon={<BarChart3 size={18} />} title="Mide el interés real" body="Contamos los clics a tu enlace de inscripción, guardados y compartidos." />
                <Benefit icon={<Check size={18} />} title="Tus inscripciones siguen siendo tuyas" body="Enlazamos a tu plataforma (web, WhatsApp o Instagram). No cobramos comisión." />
              </ul>
            </div>
            <div className="reveal">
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
      <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${color}`} aria-hidden>{icon}</span>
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

function MiniRow({ edition: e }: { edition: EditionCardRow }) {
  return (
    <li>
      <a href={`/e/${e.slug}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.02]">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: e.sport_color }} aria-hidden />
        <span className="w-16 shrink-0 font-mono text-xs text-muted">{formatShortDate(e.starts_at).slice(4)}</span>
        <span className="flex-1 truncate font-display text-sm font-bold">{e.title}</span>
        <span className="hidden font-mono text-xs text-muted sm:inline">{e.city}</span>
      </a>
    </li>
  );
}
