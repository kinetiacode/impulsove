/**
 * Aviso por correo al equipo tras cada ingesta: un resumen con un enlace de revisión por evento.
 * El enlace abre una página con los datos y los botones Aprobar / Rechazar (apps/web, /admin/revision).
 * Funciones puras (`buildReviewEmail`) + un envío mínimo por Resend; sin dependencias.
 */
import type { SourceReport } from './run.ts';

export interface PendingCandidate {
  id: string;
  review_token: string;
  matched_edition_id: string | null;
  payload: {
    /** 'club' en los run clubs enviados por el formulario. */
    kind?: string;
    day_of_week?: number;
    time?: string;
    meeting_point?: string;
    title?: string;
    starts_at?: string;
    city?: string | null;
    venue_name?: string | null;
    sport_guess?: string | null;
    price_min_usd?: number | null;
    registration_url?: string;
    races?: { label: string }[];
  };
  source: { name: string } | null;
}

export interface ReviewEmail {
  subject: string;
  text: string;
  html: string;
}

/** Máximo de eventos por correo (el resto queda pendiente y se avisa en la siguiente corrida). */
export const MAX_PER_EMAIL = 25;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function formatWhen(iso: string | undefined): string {
  if (!iso) return 'fecha por confirmar';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'fecha por confirmar';
  return new Intl.DateTimeFormat('es-VE', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Caracas',
  }).format(d);
}

export function reviewUrl(baseUrl: string, token: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/admin/revision/${token}`;
}

function describe(c: PendingCandidate): { title: string; meta: string; kind: string } {
  const p = c.payload;
  if (p.kind === 'club') {
    const days = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];
    const when = ['Todos los', days[p.day_of_week ?? -1], p.time].filter(Boolean).join(' ');
    return {
      title: p.title?.trim() || 'Run club sin nombre',
      meta: [when, p.meeting_point, p.city].filter(Boolean).join(' · '),
      kind: 'Run club nuevo',
    };
  }
  const place = [p.venue_name, p.city].filter(Boolean).join(', ');
  const price = p.price_min_usd != null ? `desde $${p.price_min_usd}` : null;
  return {
    title: p.title?.trim() || 'Evento sin título',
    meta: [formatWhen(p.starts_at), place || null, price, c.source?.name].filter(Boolean).join(' · '),
    kind: c.matched_edition_id ? 'Actualiza un evento que ya está publicado' : 'Evento nuevo',
  };
}

export function buildReviewEmail(opts: {
  candidates: PendingCandidate[];
  baseUrl: string;
  reports: SourceReport[];
}): ReviewEmail | null {
  const { baseUrl, reports } = opts;
  const failed = reports.filter((r) => !r.ok);
  const shown = opts.candidates.slice(0, MAX_PER_EMAIL);
  const hidden = opts.candidates.length - shown.length;
  if (!shown.length && !failed.length) return null;

  const subjectParts: string[] = [];
  if (opts.candidates.length) subjectParts.push(`${opts.candidates.length} evento${opts.candidates.length === 1 ? '' : 's'} por revisar`);
  if (failed.length) subjectParts.push(`${failed.length} fuente${failed.length === 1 ? '' : 's'} con error`);
  const subject = `Impulso VE · ${subjectParts.join(' · ')}`;

  const textLines: string[] = [];
  const htmlItems: string[] = [];
  for (const c of shown) {
    const d = describe(c);
    const url = reviewUrl(baseUrl, c.review_token);
    textLines.push(`• ${d.title}\n  ${d.kind} — ${d.meta}\n  Revisar: ${url}`);
    htmlItems.push(
      `<tr><td style="padding:14px 0;border-bottom:1px solid #e6e8eb">` +
        `<div style="font-size:12px;color:#8a919b;text-transform:uppercase;letter-spacing:.06em">${esc(d.kind)}</div>` +
        `<div style="font-size:16px;font-weight:700;margin:2px 0">${esc(d.title)}</div>` +
        `<div style="font-size:13px;color:#4b525c">${esc(d.meta)}</div>` +
        `<a href="${esc(url)}" style="display:inline-block;margin-top:10px;background:#FF5A1F;color:#0D0F12;text-decoration:none;font-weight:700;font-size:14px;padding:9px 16px;border-radius:999px">Revisar y decidir</a>` +
        `</td></tr>`,
    );
  }

  const errorText = failed.map((r) => `• ${r.source}: ${r.error ?? 'error desconocido'}`).join('\n');
  const text = [
    shown.length ? `Eventos detectados hoy (revísalos y decide; nada se publica solo):\n\n${textLines.join('\n\n')}` : '',
    hidden > 0 ? `\n… y ${hidden} más. Quedan pendientes y los verás en el próximo aviso.` : '',
    failed.length ? `\nFuentes con error:\n${errorText}` : '',
    '\n— Impulso VE by Kinetia',
  ]
    .filter(Boolean)
    .join('\n');

  const html =
    `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#0D0F12">` +
    `<h2 style="margin:0 0 4px">Eventos por revisar</h2>` +
    `<p style="margin:0 0 12px;color:#4b525c;font-size:14px">Nada se publica solo: cada enlace abre una página con los datos y los botones <b>Aprobar</b> o <b>Rechazar</b>.</p>` +
    (shown.length ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${htmlItems.join('')}</table>` : '') +
    (hidden > 0 ? `<p style="font-size:13px;color:#4b525c">… y ${hidden} más. Quedan pendientes y los verás en el próximo aviso.</p>` : '') +
    (failed.length
      ? `<div style="margin-top:16px;padding:12px;background:#fff4e5;border-radius:10px;font-size:13px"><b>Fuentes con error</b><br>${failed
          .map((r) => `${esc(r.source)}: ${esc(r.error ?? 'error desconocido')}`)
          .join('<br>')}</div>`
      : '') +
    `<p style="margin-top:20px;font-size:12px;color:#8a919b">Impulso VE by Kinetia</p></div>`;

  return { subject, text, html };
}

export interface MailConfig {
  resendKey: string;
  from: string;
  to: string[];
  baseUrl: string;
}

/** Lee la configuración del correo; devuelve null si falta algo (la ingesta sigue sin avisar). */
export function mailConfigFromEnv(get: (k: string) => string | undefined): MailConfig | null {
  const resendKey = get('RESEND_API_KEY');
  const from = get('RESEND_FROM');
  const to = (get('REVIEW_EMAIL_TO') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const baseUrl = get('REVIEW_BASE_URL');
  if (!resendKey || !from || !to.length || !baseUrl) return null;
  return { resendKey, from, to, baseUrl };
}

export async function sendEmail(cfg: MailConfig, mail: ReviewEmail, fetchImpl: typeof fetch = fetch): Promise<void> {
  const res = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: cfg.from, to: cfg.to, subject: mail.subject, text: mail.text, html: mail.html }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

export interface NotifyDb {
  listToNotify(limit: number): Promise<PendingCandidate[]>;
  markNotified(ids: string[]): Promise<void>;
}

/**
 * Envía el resumen y marca como avisados SOLO los que salieron en el correo (si el envío falla,
 * se reintenta en la siguiente corrida). Nunca lanza: un fallo de correo no debe romper la ingesta.
 */
export async function notifyReviewers(opts: {
  db: NotifyDb;
  config: MailConfig | null;
  reports: SourceReport[];
  fetchImpl?: typeof fetch;
}): Promise<{ sent: boolean; candidates: number; error?: string }> {
  if (!opts.config) return { sent: false, candidates: 0, error: 'correo no configurado' };
  try {
    const candidates = await opts.db.listToNotify(MAX_PER_EMAIL + 1);
    const mail = buildReviewEmail({ candidates, baseUrl: opts.config.baseUrl, reports: opts.reports });
    if (!mail) return { sent: false, candidates: 0 };
    await sendEmail(opts.config, mail, opts.fetchImpl);
    const included = candidates.slice(0, MAX_PER_EMAIL);
    if (included.length) await opts.db.markNotified(included.map((c) => c.id));
    return { sent: true, candidates: included.length };
  } catch (err) {
    return { sent: false, candidates: 0, error: (err as Error).message ?? String(err) };
  }
}
