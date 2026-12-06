/**
 * Edge Function `ingest` — ingesta diaria de eventos desde webs públicas de promotoras.
 * La dispara pg_cron (migración 20261122000005) a las 04:30 de Caracas. Solo escribe en la
 * cola `ingest_candidates`; nunca publica ediciones. Ver README.md y design/fuentes-ingesta.md.
 *
 *   POST /functions/v1/ingest            → todas las fuentes habilitadas
 *   POST /functions/v1/ingest {"only":["hipereventos"]}
 *
 * Autorización: `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY | INGEST_CRON_SECRET>`.
 */
import { ADAPTERS } from './adapters/index.ts';
import { createRestDb } from './lib/db.ts';
import { botUserAgent, DEFAULT_BOT_INFO_URL, PoliteFetcher } from './lib/http.ts';
import { mailConfigFromEnv, notifyReviewers } from './lib/notify.ts';
import { caracasToday } from './lib/normalize.ts';
import { runIngest } from './lib/run.ts';

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** La web pública explica el bot en /bot; sin REVIEW_BASE_URL se enlaza a Kinetia. */
function botInfoUrl(): string {
  const base = Deno.env.get('REVIEW_BASE_URL')?.replace(/\/+$/, '');
  return base ? `${base}/bot` : DEFAULT_BOT_INFO_URL;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) return new Response('Faltan SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY', { status: 500 });

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const allowed = [serviceKey, Deno.env.get('INGEST_CRON_SECRET')].filter((k): k is string => !!k);
  if (!token || !allowed.some((k) => timingSafeEqual(token, k))) {
    return new Response('Unauthorized', { status: 401 });
  }

  let only: string[] | undefined;
  let notifyOnly = false;
  try {
    const body = await req.json();
    if (Array.isArray(body?.only)) only = body.only.filter((s: unknown): s is string => typeof s === 'string');
    // Modo aviso: lo usa el trigger de "Publica tu evento" para mandar el correo en el acto, sin recorrer fuentes.
    notifyOnly = body?.notify_only === true;
  } catch {
    // Cuerpo vacío o no-JSON → todas las fuentes.
  }

  const db = createRestDb(supabaseUrl, serviceKey);
  const reports = notifyOnly
    ? []
    : await runIngest({
        db,
        fetcher: new PoliteFetcher({ userAgent: botUserAgent(botInfoUrl()) }),
        adapters: ADAPTERS,
        today: caracasToday(),
        only,
      });
  console.log(JSON.stringify({ event: notifyOnly ? 'ingest_notify_only' : 'ingest_run', reports }));

  // Aviso al equipo (solo si el correo está configurado). Nunca rompe la ingesta.
  const notified = await notifyReviewers({ db, config: mailConfigFromEnv((k) => Deno.env.get(k)), reports });
  console.log(JSON.stringify({ event: 'ingest_notify', ...notified }));

  return Response.json({ ok: reports.every((r) => r.ok), reports, notified }, { status: reports.every((r) => r.ok) ? 200 : 207 });
});
