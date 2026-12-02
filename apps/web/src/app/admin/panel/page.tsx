import { formatShortDate } from '@impulsove/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { buttonClasses, Card, Container, Logo, Skeleton } from '@/components/ui';
import { adminPassword, isAdmin, MIN_PASSWORD } from '@/lib/admin-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { login, logout } from './actions';
import { loadPanel } from './data';

export const metadata: Metadata = {
  title: 'Panel interno',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ e?: string }> };

export default function PanelPage(props: Props) {
  return (
    <>
      <header className="border-b border-outline/60">
        <Container className="flex h-16 items-center justify-between gap-3">
          <Link href="/" aria-label="Impulso VE, inicio">
            <Logo />
          </Link>
          <span className="font-mono text-xs tracking-wider text-muted uppercase">Panel interno</span>
        </Container>
      </header>
      <main className="py-8">
        <Container>
          <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
            <PanelBody {...props} />
          </Suspense>
        </Container>
      </main>
    </>
  );
}

async function PanelBody({ searchParams }: Props) {
  const { e } = await searchParams;
  if (!adminPassword()) {
    return <p className="text-sm text-muted">El panel está cerrado: falta el secreto ADMIN_PASSWORD (mínimo {MIN_PASSWORD} caracteres) en el servidor.</p>;
  }
  // Ningún dato se consulta antes de comprobar la sesión.
  if (!(await isAdmin())) return <LoginForm failed={!!e} />;

  const db = supabaseAdmin();
  if (!db) return <p className="text-sm text-muted">Falta SUPABASE_SERVICE_ROLE_KEY en el servidor.</p>;
  const data = await loadPanel(db).catch(() => null);
  if (!data) return <p className="text-sm text-error">No se pudieron leer los datos. Revisa la clave de servicio y que las migraciones estén al día.</p>;
  const t = data.totals;

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Cómo va Impulso VE</h1>
        <form action={logout}>
          <button type="submit" className={buttonClasses('outline', 'md')}>Cerrar sesión</button>
        </form>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat n={t.pending} label="Por revisar" hint={`${t.approved} aprobados · ${t.rejected} rechazados`} />
        <Stat n={t.upcoming} label="Eventos próximos" hint={`${t.published} publicados en total`} />
        <Stat n={t.waitlist} label="En lista de espera" hint="esperan el lanzamiento" />
        <Stat n={t.submissions} label="Envíos del formulario" hint={`${t.devices} teléfonos con alertas`} />
        <Stat n={t.android} label="Esperan Android" />
        <Stat n={t.ios} label="Esperan iPhone" />
        {data.clicks.map((c) => (
          <Stat key={c.label} n={c.n} label={c.label} />
        ))}
      </div>

      <Section title="Por revisar" empty={data.pendingRows.length === 0}>
        <Table head={['Evento', 'Fecha del evento', 'Fuente', '']}>
          {data.pendingRows.map((r) => (
            <tr key={r.review_token}>
              <Td>{r.payload.title ?? 'Sin título'}</Td>
              <Td>{r.payload.starts_at ? formatShortDate(r.payload.starts_at) : '—'}</Td>
              <Td>{r.source?.name ?? '—'}</Td>
              <Td><Link href={`/admin/revision/${r.review_token}`} className="font-bold text-primary hover:underline">Revisar</Link></Td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section title="Eventos montados" empty={data.publishedRows.length === 0}>
        <Table head={['Evento', 'Fecha', 'Estado']}>
          {data.publishedRows.map((r) => (
            <tr key={r.slug}>
              <Td><Link href={`/e/${r.slug}`} className="text-primary hover:underline">{r.title}</Link></Td>
              <Td>{formatShortDate(r.starts_at)}</Td>
              <Td>{r.status}</Td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section title="Lista de espera" empty={data.leads.length === 0}>
        <Table head={['Correo', 'Teléfono', 'País', 'Ciudad', 'Se anotó']}>
          {data.leads.map((l) => (
            <tr key={l.email}>
              <Td>{l.email}</Td>
              <Td>{l.device_os === 'ios' ? 'iPhone' : 'Android'}</Td>
              <Td>{countryName(l.country)}</Td>
              <Td>{l.city ?? '—'}</Td>
              <Td>{formatShortDate(l.created_at)}</Td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section title="Envíos recientes" empty={data.submissionRows.length === 0}>
        <Table head={['Qué', 'Tipo', 'Desde', 'Contacto', 'Fecha']}>
          {data.submissionRows.map((s) => (
            <tr key={s.id}>
              <Td>{s.payload.title ?? s.payload.name ?? s.payload.message ?? '—'}</Td>
              <Td>{s.type === 'new_event' ? 'Evento' : s.type === 'new_club' ? 'Run club' : 'Reporte'}</Td>
              <Td>{s.source}</Td>
              <Td>{s.contact_info ?? '—'}</Td>
              <Td>{formatShortDate(s.created_at)}</Td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section title="Fuentes de la ingesta" empty={data.sources.length === 0}>
        <Table head={['Fuente', 'Última corrida', 'Resultado']}>
          {data.sources.map((s) => (
            <tr key={s.name}>
              <Td>{s.name}{s.enabled ? '' : ' (sin corrida diaria)'}</Td>
              <Td>{s.last_run_at ? formatShortDate(s.last_run_at) : '—'}</Td>
              <Td>{s.last_status ?? '—'}</Td>
            </tr>
          ))}
        </Table>
      </Section>
    </div>
  );
}

const regions = new Intl.DisplayNames(['es'], { type: 'region' });
const countryName = (code: string | null) => (code ? (regions.of(code) ?? code) : '—');

function LoginForm({ failed }: { failed: boolean }) {
  return (
    <Card className="mx-auto max-w-sm space-y-4 p-6">
      <h1 className="font-display text-xl font-bold">Acceso del equipo</h1>
      <form action={login} className="space-y-3">
        <label className="block space-y-1.5">
          <span className="font-mono text-xs tracking-wider text-muted uppercase">Contraseña</span>
          <input name="password" type="password" required autoComplete="current-password" className="h-12 w-full rounded-xl border border-outline bg-lowest px-4 text-sm text-fg outline-none focus:border-primary" />
        </label>
        {failed ? <p role="alert" className="text-sm text-error">Contraseña incorrecta.</p> : null}
        <button type="submit" className={buttonClasses('primary', 'lg', 'w-full')}>Entrar</button>
      </form>
    </Card>
  );
}

function Stat({ n, label, hint }: { n: number; label: string; hint?: string }) {
  return (
    <Card className="p-4">
      <p className="font-mono text-3xl font-semibold tabular">{n}</p>
      <p className="mt-1 font-display text-sm font-bold">{label}</p>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </Card>
  );
}

function Section({ title, empty, children }: { title: string; empty: boolean; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      {empty ? <p className="text-sm text-muted">Todavía no hay nada aquí.</p> : children}
    </section>
  );
}

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-outline">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <thead className="bg-elevated">
          <tr>
            {head.map((h, i) => (
              <th key={i} className="px-4 py-2 font-mono text-xs font-medium tracking-wider text-muted uppercase">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-outline/60">{children}</tbody>
      </table>
    </div>
  );
}

function Td({ children }: { children: ReactNode }) {
  return <td className="px-4 py-2.5 align-top [overflow-wrap:anywhere]">{children}</td>;
}
