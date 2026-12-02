import { formatShortDate } from '@impulsove/shared';
import { Activity, CalendarCheck, CheckCircle2, ClipboardList, Mail, TriangleAlert, Users, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Card, CountUp } from '@/components/ui';
import type { PanelData } from './data';

/** Naranja de marca + azul: par validado para daltonismo y contraste en tema claro y oscuro. */
const SERIES = { ios: '#E8531C', android: '#3987E5' } as const;
const DAYS = 14;

const css = `
@keyframes pn-grow-x { from { transform: scaleX(0) } to { transform: scaleX(1) } }
@keyframes pn-grow-y { from { transform: scaleY(0) } to { transform: scaleY(1) } }
@keyframes pn-in { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: none } }
.pn-in { animation: pn-in .6s cubic-bezier(.2,.8,.2,1) backwards; }
.pn-x { transform-origin: left; animation: pn-grow-x .9s cubic-bezier(.2,.8,.2,1) .25s backwards; }
.pn-y { transform-origin: bottom; animation: pn-grow-y .8s cubic-bezier(.2,.8,.2,1) backwards; }
@media (prefers-reduced-motion: reduce) { .pn-in, .pn-x, .pn-y { animation: none; } }
`;

const regions = new Intl.DisplayNames(['es'], { type: 'region' });
const countryName = (code: string | null) => (code ? (regions.of(code) ?? code) : 'Sin dato');

/** Día calendario en Venezuela (UTC-4 fijo). */
const caracasDay = (iso: string) => new Date(Date.parse(iso) - 4 * 3_600_000).toISOString().slice(0, 10);

function signupsByDay(leads: PanelData['leads'], now: string) {
  const counts = new Map<string, number>();
  for (const l of leads) counts.set(caracasDay(l.created_at), (counts.get(caracasDay(l.created_at)) ?? 0) + 1);
  return Array.from({ length: DAYS }, (_, i) => {
    const day = caracasDay(new Date(Date.parse(now) - (DAYS - 1 - i) * 86_400_000).toISOString());
    return { day, n: counts.get(day) ?? 0 };
  });
}

function byCountry(leads: PanelData['leads']) {
  const counts = new Map<string, number>();
  for (const l of leads) counts.set(countryName(l.country), (counts.get(countryName(l.country)) ?? 0) + 1);
  return [...counts].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n).slice(0, 6);
}

export function Dashboard({ data, now }: { data: PanelData; now: string }) {
  const t = data.totals;
  const days = signupsByDay(data.leads, now);
  const peak = Math.max(1, ...days.map((d) => d.n));
  const platforms = t.ios + t.android;

  return (
    <div className="space-y-8">
      <style>{css}</style>

      <nav aria-label="Secciones del panel" className="flex gap-2 overflow-x-auto pb-1">
        {[
          ['resumen', 'Resumen'],
          ['revisar', `Por revisar (${t.pending})`],
          ['eventos', 'Eventos'],
          ['espera', 'Lista de espera'],
          ['envios', 'Envíos'],
          ['fuentes', 'Fuentes'],
        ].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="shrink-0 rounded-full border border-outline bg-surface px-4 py-2 font-display text-sm font-bold transition-colors hover:border-primary hover:text-primary">
            {label}
          </a>
        ))}
      </nav>

      <div id="resumen" className="grid scroll-mt-4 grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi i={0} icon={ClipboardList} tone="#FFB020" n={t.pending} label="Por revisar" hint={t.pending ? 'Esperan tu decisión' : 'Todo al día'} href="#revisar" />
        <Kpi i={1} icon={CalendarCheck} tone="#E8531C" n={t.upcoming} label="Eventos próximos" hint={`${t.published} publicados en total`} href="#eventos" />
        <Kpi i={2} icon={Mail} tone="#7FA300" n={t.waitlist} label="En lista de espera" hint="Esperan el lanzamiento" href="#espera" />
        <Kpi i={3} icon={Users} tone="#3987E5" n={t.submissions} label="Envíos del formulario" hint={`${t.devices} teléfonos con alertas`} href="#envios" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Inscripciones por día" subtitle={`Últimos ${DAYS} días`} delay={160}>
          <div className="flex h-44 items-end gap-0.5 border-b border-outline" role="img" aria-label={`Inscripciones en los últimos ${DAYS} días: ${days.reduce((a, d) => a + d.n, 0)}`}>
            {days.map((d, i) => (
              <div key={d.day} className="group relative flex h-full flex-1 flex-col items-center justify-end">
                <span className="pointer-events-none absolute -top-1 z-10 rounded-md border border-outline bg-elevated px-2 py-1 font-mono text-xs whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100">
                  {formatShortDate(`${d.day}T12:00:00-04:00`)}: {d.n}
                </span>
                <div
                  className="pn-y w-full max-w-6 rounded-t-[4px] bg-primary transition-opacity group-hover:opacity-75"
                  style={{ height: d.n ? `${Math.max(6, (d.n / peak) * 85)}%` : 0, animationDelay: `${250 + i * 35}ms` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between font-mono text-xs text-muted">
            <span>{formatShortDate(`${days[0]!.day}T12:00:00-04:00`)}</span>
            <span>Hoy</span>
          </div>
        </Panel>

        <Panel title="Qué teléfono usan" subtitle="Quienes esperan la app" delay={220}>
          {platforms === 0 ? (
            <Empty>Aún no hay inscripciones.</Empty>
          ) : (
            <>
              <div className="pn-x flex h-4 gap-0.5 overflow-hidden rounded-[4px]">
                {t.ios ? <div style={{ flex: t.ios, background: SERIES.ios }} title={`iPhone: ${t.ios}`} /> : null}
                {t.android ? <div style={{ flex: t.android, background: SERIES.android }} title={`Android: ${t.android}`} /> : null}
              </div>
              <ul className="mt-4 space-y-2">
                {(
                  [
                    ['iPhone', t.ios, SERIES.ios],
                    ['Android', t.android, SERIES.android],
                  ] as const
                ).map(([label, n, color]) => (
                  <li key={label} className="flex items-center gap-2 text-sm">
                    <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                    <span className="flex-1">{label}</span>
                    <span className="font-mono font-semibold tabular">{n}</span>
                    <span className="w-12 text-right font-mono text-xs text-muted tabular">{Math.round((n / platforms) * 100)}%</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Lo que hace la gente" subtitle="Toques registrados en web y app (pueden incluir visitas automáticas)" delay={280}>
          <Bars rows={data.clicks.map((c) => ({ label: c.label, n: c.n }))} />
        </Panel>
        <Panel title="Desde dónde se inscriben" subtitle="País de la lista de espera" delay={340}>
          {data.leads.length ? <Bars rows={byCountry(data.leads)} /> : <Empty>Aún no hay inscripciones.</Empty>}
        </Panel>
      </div>

      <Section id="revisar" title="Por revisar" empty={data.pendingRows.length === 0} emptyText="No hay nada pendiente. Todo al día.">
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.pendingRows.map((r, i) => (
            <li key={r.review_token} className="pn-in" style={{ animationDelay: `${i * 60}ms` }}>
              <Link href={`/admin/revision/${r.review_token}`} className="card group flex h-full items-center gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-primary">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap gap-1.5">
                    {r.matched_edition_id ? <Tag tone="#3987E5">Cambio en evento publicado</Tag> : <Tag tone="#E8531C">Evento nuevo</Tag>}
                    <Tag>{r.source?.name ?? 'Sin fuente'}</Tag>
                  </div>
                  <p className="line-clamp-2 font-display font-bold">{r.payload.title ?? 'Sin título'}</p>
                  <p className="font-mono text-xs text-muted">{r.payload.starts_at ? formatShortDate(r.payload.starts_at) : 'Sin fecha'}</p>
                </div>
                <span className="shrink-0 font-display text-sm font-bold text-primary transition-transform group-hover:translate-x-1">Revisar →</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="eventos" title="Eventos montados" empty={data.publishedRows.length === 0}>
        <Table head={['Evento', 'Fecha', 'Estado']}>
          {data.publishedRows.map((r) => (
            <tr key={r.slug} className="transition-colors hover:bg-fg/[0.03]">
              <Td><Link href={`/e/${r.slug}`} className="font-bold hover:text-primary">{r.title}</Link></Td>
              <Td>{formatShortDate(r.starts_at)}</Td>
              <Td><StatusTag status={r.status} past={Date.parse(r.starts_at) < Date.parse(now)} /></Td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section id="espera" title="Lista de espera" empty={data.leads.length === 0}>
        <Table head={['Correo', 'Teléfono', 'País', 'Ciudad', 'Se anotó']}>
          {data.leads.map((l) => (
            <tr key={l.email} className="transition-colors hover:bg-fg/[0.03]">
              <Td>{l.email}</Td>
              <Td><Tag tone={l.device_os === 'ios' ? SERIES.ios : SERIES.android}>{l.device_os === 'ios' ? 'iPhone' : 'Android'}</Tag></Td>
              <Td>{countryName(l.country)}</Td>
              <Td>{l.city ?? '—'}</Td>
              <Td>{formatShortDate(l.created_at)}</Td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section id="envios" title="Envíos recientes" empty={data.submissionRows.length === 0}>
        <Table head={['Qué enviaron', 'Tipo', 'Desde', 'Contacto', 'Fecha']}>
          {data.submissionRows.map((s) => (
            <tr key={s.id} className="transition-colors hover:bg-fg/[0.03]">
              <Td>{s.payload.title ?? s.payload.name ?? s.payload.message ?? '—'}</Td>
              <Td><Tag>{s.type === 'new_event' ? 'Evento' : s.type === 'new_club' ? 'Run club' : 'Reporte'}</Tag></Td>
              <Td>{s.source === 'web' ? 'Web' : 'App'}</Td>
              <Td>{s.contact_info ?? '—'}</Td>
              <Td>{formatShortDate(s.created_at)}</Td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section id="fuentes" title="Fuentes de eventos" empty={data.sources.length === 0}>
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {data.sources.map((s) => {
            const failed = !!s.last_status && /error|fail|falló/i.test(s.last_status);
            const Icon = failed ? TriangleAlert : s.last_run_at ? CheckCircle2 : Activity;
            return (
              <li key={s.name} className="card space-y-1.5 p-4">
                <p className="flex items-center gap-2 font-display font-bold">
                  <Icon size={18} aria-hidden style={{ color: failed ? '#E5484D' : s.last_run_at ? '#3DBE6A' : undefined }} />
                  {s.name}
                </p>
                <p className="text-xs text-muted">
                  {!s.enabled ? 'Entra al momento (sin corrida diaria)' : failed ? 'La última corrida falló' : s.last_run_at ? `Funcionando · última corrida ${formatShortDate(s.last_run_at)}` : 'Todavía no ha corrido'}
                </p>
                {failed ? <p className="font-mono text-xs text-muted [overflow-wrap:anywhere]">{s.last_status}</p> : null}
              </li>
            );
          })}
        </ul>
      </Section>
    </div>
  );
}

function Kpi({ i, icon: Icon, tone, n, label, hint, href }: { i: number; icon: LucideIcon; tone: string; n: number; label: string; hint: string; href: string }) {
  return (
    <a href={href} className="pn-in card group relative block overflow-hidden p-5 transition-all hover:-translate-y-1" style={{ animationDelay: `${i * 80}ms` }}>
      <span aria-hidden className="absolute -top-10 -right-10 h-32 w-32 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-40" style={{ background: tone }} />
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px]" style={{ background: tone }} />
      <span aria-hidden className="inline-flex h-10 w-10 items-center justify-center rounded-xl transition-transform group-hover:scale-110 group-hover:-rotate-6" style={{ background: `${tone}22`, color: tone }}>
        <Icon size={20} />
      </span>
      <p className="mt-3 font-mono text-4xl font-semibold tabular"><CountUp value={n} /></p>
      <p className="font-display text-sm font-bold">{label}</p>
      <p className="text-xs text-muted">{hint}</p>
    </a>
  );
}

/** Barras horizontales de una sola serie: un color, valor escrito al final de cada fila. */
function Bars({ rows }: { rows: { label: string; n: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} className="group" title={`${r.label}: ${r.n}`}>
          <div className="flex justify-between gap-3 text-sm">
            <span>{r.label}</span>
            <span className="font-mono font-semibold tabular">{r.n}</span>
          </div>
          <div className="mt-1 h-2.5 rounded-r-[4px] bg-fg/[0.06]">
            <div className="pn-x h-full rounded-r-[4px] bg-primary transition-opacity group-hover:opacity-75" style={{ width: `${(r.n / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Panel({ title, subtitle, delay, children }: { title: string; subtitle: string; delay: number; children: ReactNode }) {
  return (
    <div className="pn-in min-w-0" style={{ animationDelay: `${delay}ms` }}>
      <Card className="h-full p-5">
        <h2 className="font-display text-lg font-bold">{title}</h2>
        <p className="mb-4 text-xs text-muted">{subtitle}</p>
        {children}
      </Card>
    </div>
  );
}

function Section({ id, title, empty, emptyText = 'Todavía no hay nada aquí.', children }: { id: string; title: string; empty: boolean; emptyText?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-4 space-y-3">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      {empty ? <Empty>{emptyText}</Empty> : children}
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-outline px-4 py-6 text-center text-sm text-muted">{children}</p>;
}

/** Etiqueta: el color va en el punto, el texto siempre en la tinta del tema. */
function Tag({ children, tone }: { children: ReactNode; tone?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-outline px-2.5 py-0.5 text-xs font-bold whitespace-nowrap" style={tone ? { background: `${tone}1F`, borderColor: `${tone}66` } : undefined}>
      {tone ? <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: tone }} /> : null}
      {children}
    </span>
  );
}

function StatusTag({ status, past }: { status: string; past: boolean }) {
  if (status === 'cancelled') return <Tag tone="#E5484D">Cancelado</Tag>;
  if (status === 'draft') return <Tag tone="#FFB020">Borrador</Tag>;
  if (past) return <Tag>Ya pasó</Tag>;
  return <Tag tone="#3DBE6A">{status === 'published' ? 'Publicado' : status}</Tag>;
}

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-outline">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <thead className="bg-elevated">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-2.5 font-mono text-xs font-medium tracking-wider text-muted uppercase">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-outline/60">{children}</tbody>
      </table>
    </div>
  );
}

function Td({ children }: { children: ReactNode }) {
  return <td className="px-4 py-3 align-top [overflow-wrap:anywhere]">{children}</td>;
}
