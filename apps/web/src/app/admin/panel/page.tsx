import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { buttonClasses, Card, Container, Logo, Skeleton } from '@/components/ui';
import { adminPassword, isAdmin, MIN_PASSWORD } from '@/lib/admin-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { login, logout } from './actions';
import { Dashboard } from './Dashboard';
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Cómo va Impulso VE</h1>
        <form action={logout}>
          <button type="submit" className={buttonClasses('outline', 'md')}>Cerrar sesión</button>
        </form>
      </div>
      <Dashboard data={data} now={new Date().toISOString()} />
    </div>
  );
}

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
