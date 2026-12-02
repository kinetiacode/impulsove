import { formatLongDate, formatTime, getSport, WEEKDAYS } from '@impulsove/shared';
import { ExternalLink } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { buttonClasses, Card, Container, Logo, Skeleton } from '@/components/ui';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { decideCandidate } from '../actions';
import { CoverField, EditForm, type EditablePayload } from '../EditForm';

export const metadata: Metadata = {
  title: 'Revisar evento',
  robots: { index: false, follow: false },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ e?: string; ok?: string }> };

interface Candidate {
  status: 'pending' | 'approved' | 'rejected' | 'duplicate';
  matched_edition_id: string | null;
  payload: {
    /** 'club' en los run clubs enviados por el formulario. */
    kind?: string;
    day_of_week?: number;
    time?: string;
    meeting_point?: string;
    pace?: string;
    title?: string;
    sport_guess?: string | null;
    starts_at?: string;
    venue_name?: string | null;
    city?: string | null;
    state?: string | null;
    registration_url?: string;
    source_url?: string;
    /** Solo en envíos del formulario "Publica tu evento". */
    from_submission?: boolean;
    time_assumed?: boolean;
    other_sport?: string;
    organizer_name?: string;
    instagram?: string;
    contact?: string;
    notes?: string;
    cover_url?: string;
    races?: { label: string; distance_km: number | null; price_usd: number | null; is_free: boolean }[];
  };
  source: { name: string } | null;
  matched: { slug: string; title: string; starts_at: string } | null;
  approved: { slug: string } | null;
}

const ERRORS: Record<string, string> = {
  invalid_club: 'No se puede publicar: faltan datos (día, hora, punto de encuentro, ciudad o estado). Cárgalo a mano o recházalo.',
  needs_sport: 'No se puede publicar: falta el deporte. Cárgalo a mano desde el dashboard o rechaza este candidato.',
  invalid: 'No se puede publicar: la fecha o el enlace de inscripción no son válidos.',
  error: 'No pudimos guardar tu decisión. Inténtalo de nuevo en un momento.',
  edit_title: 'Escribe el nombre del evento (mínimo 3 letras).',
  edit_sport: 'Elige un deporte.',
  edit_date: 'Revisa la fecha y la hora.',
  edit_url: 'El enlace de inscripción debe empezar por https://',
  edit_number: 'Revisa kilómetros y precios: solo números (o «gratis»).',
  bad_image: 'No se pudo subir el banner. Usa JPG, PNG o WebP de máximo 1 MB.',
  sin_configurar: 'El servidor no tiene la clave de servicio configurada (SUPABASE_SERVICE_ROLE_KEY).',
};

/** Página del enlace del correo: muestra los datos y pide confirmación (nunca decide al abrirse). */
export default function ReviewPage(props: Props) {
  return (
    <>
      <header className="border-b border-outline/60">
        <Container className="flex h-16 items-center">
          <Link href="/" aria-label="Impulso VE, inicio">
            <Logo />
          </Link>
        </Container>
      </header>
      <main className="py-10">
        <Container className="max-w-2xl">
          <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
            <ReviewBody {...props} />
          </Suspense>
        </Container>
      </main>
    </>
  );
}

async function loadCandidate(token: string): Promise<Candidate | 'sin_configurar' | null> {
  const db = supabaseAdmin();
  if (!db) return 'sin_configurar';
  const { data } = await db
    .from('ingest_candidates')
    .select('status, matched_edition_id, payload, source:ingest_sources(name)')
    .eq('review_token', token)
    .maybeSingle();
  if (!data) return null;
  const row = data as unknown as Omit<Candidate, 'matched' | 'approved'>;
  let matched: Candidate['matched'] = null;
  let approved: Candidate['approved'] = null;
  if (row.matched_edition_id) {
    const { data: ed } = await db.from('event_editions').select('slug, title, starts_at').eq('id', row.matched_edition_id).maybeSingle();
    if (ed) {
      matched = ed as Candidate['matched'];
      if (row.status === 'approved') approved = { slug: (ed as { slug: string }).slug };
    }
  }
  return { ...row, matched, approved };
}

async function ReviewBody({ params, searchParams }: Props) {
  const { token } = await params;
  const { e, ok } = await searchParams;
  if (!UUID.test(token)) notFound();

  const c = await loadCandidate(token);
  if (c === 'sin_configurar') return <Notice tone="warn">{ERRORS.sin_configurar}</Notice>;
  if (!c) notFound();

  const p = c.payload;
  if (p.kind === 'club') return <ClubReview token={token} candidate={c} error={e} />;
  const sport = p.sport_guess ? getSport(p.sport_guess) : null;
  const place = [p.venue_name, p.city, p.state].filter(Boolean).join(', ');
  const decided = c.status === 'approved' || c.status === 'rejected';

  return (
    <div className="space-y-5">
      <div>
        <p className="font-mono text-xs tracking-wider text-muted uppercase">
          {c.matched ? 'Actualiza un evento ya publicado' : 'Evento nuevo'} · {c.source?.name ?? 'fuente'}
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-balance">{p.title ?? 'Evento sin título'}</h1>
      </div>

      {e && ERRORS[e] ? <Notice tone="warn">{ERRORS[e]}</Notice> : null}
      {ok === 'saved' ? <Notice tone="ok">Cambios guardados. Aún no está publicado.</Notice> : null}
      {ok === 'cover' ? <Notice tone="ok">Banner actualizado.</Notice> : null}

      <Card className="space-y-4 p-5">
        <Row label="Fecha">{p.starts_at ? `${formatLongDate(p.starts_at)} · ${formatTime(p.starts_at)}` : 'Sin fecha'}</Row>
        <Row label="Lugar">{place || 'Sin lugar: se publicará sin sede'}</Row>
        <Row label="Deporte">{sport ? sport.name : 'Sin deporte (no se puede publicar)'}</Row>
        <Row label="Modalidades">
          {p.races?.length ? (
            <ul className="space-y-1">
              {p.races.map((r, i) => (
                <li key={i} className="flex justify-between gap-4 font-mono text-sm">
                  <span>{r.label}</span>
                  <span className="text-muted">{r.is_free ? 'Gratis' : r.price_usd != null ? `$${r.price_usd}` : 'Precio por confirmar'}</span>
                </li>
              ))}
            </ul>
          ) : (
            'Sin modalidades'
          )}
        </Row>
        {p.registration_url ? (
          <Row label="Inscripción oficial">
            <a href={p.registration_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 break-all text-primary hover:underline">
              {p.registration_url} <ExternalLink size={14} aria-hidden />
            </a>
          </Row>
        ) : null}
        {!p.registration_url ? <Row label="Inscripción oficial">Sin enlace: se publicará sin botón de inscripción.</Row> : null}
        {p.from_submission ? (
          <>
            {p.time_assumed ? <Row label="Hora">No la indicaron: se publicará a las 7:00 a.m.</Row> : null}
            {p.other_sport ? <Row label="Deporte indicado">{p.other_sport}</Row> : null}
            {p.organizer_name ? <Row label="Organizador">{p.organizer_name}</Row> : null}
            {p.instagram ? <Row label="Instagram">@{p.instagram.replace(/^@/, '')}</Row> : null}
            {p.contact ? <Row label="Contacto">{p.contact}</Row> : null}
            {p.notes ? <Row label="Notas">{p.notes}</Row> : null}
          </>
        ) : null}
        {c.matched ? (
          <Row label="Ya publicado como">
            <Link href={`/e/${c.matched.slug}`} className="text-primary hover:underline">
              {c.matched.title}
            </Link>{' '}
            <span className="text-muted">({formatLongDate(c.matched.starts_at)})</span>
          </Row>
        ) : null}
      </Card>

      {c.status === 'approved' ? (
        <Notice tone="ok">
          Ya está aprobado y publicado.{' '}
          {c.approved ? (
            <Link href={`/e/${c.approved.slug}`} className="font-bold underline">
              Ver la ficha
            </Link>
          ) : null}
        </Notice>
      ) : c.status === 'rejected' ? (
        <Notice tone="muted">Este evento fue rechazado y no se publicó.</Notice>
      ) : null}

      {!decided ? <EditForm token={token} payload={p as EditablePayload} isUpdate={!!c.matched} /> : null}

      {c.status === 'approved' ? (
        <form action={decideCandidate} className="space-y-3">
          <input type="hidden" name="token" value={token} />
          <Card className="p-5">
            <CoverField current={p.cover_url} />
          </Card>
          <button type="submit" name="decision" value="cover" className={buttonClasses('surface', 'md')}>
            Guardar banner
          </button>
        </form>
      ) : null}
    </div>
  );
}

function ClubReview({ token, candidate: c, error }: { token: string; candidate: Candidate; error?: string }) {
  const p = c.payload;
  return (
    <div className="space-y-5">
      <div>
        <p className="font-mono text-xs tracking-wider text-muted uppercase">Run club nuevo · {c.source?.name ?? 'fuente'}</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-balance">{p.title ?? 'Run club sin nombre'}</h1>
      </div>

      {error && ERRORS[error] ? <Notice tone="warn">{ERRORS[error]}</Notice> : null}

      <Card className="space-y-4 p-5">
        <Row label="Día">{WEEKDAYS[p.day_of_week ?? -1] ?? 'Sin indicar'}, cada semana</Row>
        <Row label="Hora">{p.time ?? 'Sin hora'}</Row>
        <Row label="Encuentro">{p.meeting_point ?? 'Sin punto de encuentro'}</Row>
        <Row label="Ciudad">{[p.city, p.state].filter(Boolean).join(', ') || 'Sin ciudad'}</Row>
        {p.pace ? <Row label="Ritmo">{p.pace}</Row> : null}
        {p.instagram ? <Row label="Instagram">@{p.instagram.replace(/^@/, '')}</Row> : null}
        {p.contact ? <Row label="Contacto">{p.contact}</Row> : null}
        {p.notes ? <Row label="Notas">{p.notes}</Row> : null}
      </Card>

      {c.status === 'approved' ? (
        <Notice tone="ok">Ya está aprobado y publicado como run club.</Notice>
      ) : c.status === 'rejected' ? (
        <Notice tone="muted">Este run club fue rechazado y no se publicó.</Notice>
      ) : (
        <form action={decideCandidate} className="flex flex-wrap gap-3">
          <input type="hidden" name="token" value={token} />
          <button type="submit" name="decision" value="approve" className={buttonClasses('primary', 'lg')}>
            Aprobar y publicar
          </button>
          <button type="submit" name="decision" value="reject" className={buttonClasses('outline', 'lg')}>
            Rechazar
          </button>
        </form>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-4">
      <p className="font-mono text-xs tracking-wider text-muted uppercase">{label}</p>
      <div className="text-sm">{children}</div>
    </div>
  );
}

function Notice({ tone, children }: { tone: 'ok' | 'warn' | 'muted'; children: ReactNode }) {
  const styles = {
    ok: 'border-secondary/40 bg-secondary/10',
    warn: 'border-primary/40 bg-primary/10',
    muted: 'border-outline bg-elevated',
  } as const;
  return <div className={`rounded-2xl border px-4 py-3 text-sm ${styles[tone]}`}>{children}</div>;
}
