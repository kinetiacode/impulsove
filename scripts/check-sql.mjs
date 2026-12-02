#!/usr/bin/env node
/**
 * Valida migraciones + seed + RLS contra Postgres + PostGIS embebido (PGlite, sin Docker).
 *   pnpm db:check
 * Crea una base en memoria, emula los roles de Supabase (anon/authenticated/service_role),
 * aplica `supabase/migrations/*.sql` y `supabase/seed.sql`, y corre aserciones como `anon`.
 * No toca ningún proyecto de Supabase.
 *
 * Nota: las aserciones de conteo asumen la fecha de hoy ≤ 2026-11-28 (primera edición del seed).
 */
import { PGlite } from '@electric-sql/pglite';
import { unaccent } from '@electric-sql/pglite/contrib/unaccent';
import { postgis } from '@electric-sql/pglite-postgis';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const db = await PGlite.create({ extensions: { postgis, unaccent } });

/** Ejecuta SQL (opcionalmente con un rol) y devuelve la primera columna de la última consulta, estilo `psql -At`. */
async function sql(text, { role } = {}) {
  if (role) await db.exec(`set role ${role};`);
  try {
    const results = await db.exec(text);
    const last = results.at(-1);
    if (!last?.rows?.length) return '';
    return last.rows
      .map((row) => {
        const v = Object.values(row)[0];
        if (typeof v === 'boolean') return v ? 't' : 'f';
        if (Array.isArray(v)) return `{${v.join(',')}}`;
        return String(v);
      })
      .join('\n');
  } finally {
    if (role) await db.exec('reset role;');
  }
}

let failures = 0;
function check(label, actual, expected) {
  const ok = String(actual).trim() === String(expected);
  if (!ok) failures++;
  console.log(`${ok ? '✔' : '✘'} ${label}${ok ? '' : `  (esperado ${expected}, obtenido ${String(actual).trim()})`}`);
}
async function checkFails(label, fn) {
  try {
    await fn();
    failures++;
    console.log(`✘ ${label} (debía fallar)`);
  } catch {
    console.log(`✔ ${label}`);
  }
}

// Roles que Supabase ya trae.
await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
`);

const migDir = join(root, 'supabase', 'migrations');
for (const f of readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort()) {
  await db.exec(readFileSync(join(migDir, f), 'utf8'));
  console.log(`✔ migración ${f}`);
}
await db.exec('grant usage on schema extensions to anon, authenticated, service_role;');
await db.exec(readFileSync(join(root, 'supabase', 'seed.sql'), 'utf8'));
console.log('✔ seed.sql\n');

const anon = { role: 'anon' };

// ---- Lectura ----
check('anon ve 35 ediciones vigentes', await sql('select public.count_editions();', anon), 35);
check(
  'feed en orden cronológico',
  await sql(
    `select bool_and(ok) from (
       select (starts_at >= lag(starts_at) over (order by starts_at, id)) is not false as ok
       from public.search_editions(p_limit => 100)) t;`,
    anon,
  ),
  't',
);
check('edición pasada oculta del feed', await sql(`select count(*) from public.search_editions(p_limit => 100) where slug = 'caracas-rock-2026';`, anon), 0);
check('edición pasada accesible por id (Mis Eventos)', await sql(`select count(*) from public.edition_cards where slug = 'caracas-rock-2026';`, anon), 1);
check('borrador invisible para anon', await sql(`select count(*) from public.event_editions where status = 'draft';`, anon), 0);
check('carreras del borrador invisibles', await sql(`select count(*) from public.event_races where distance_km = 42.2 and price_usd = 65;`, anon), 0);
check('filtro gratis', await sql(`select public.count_editions(p_cost => 'free');`, anon), 3);
check('filtro pagos', await sql(`select public.count_editions(p_cost => 'paid');`, anon), 32);
check('filtro trail', await sql(`select public.count_editions(p_sports => array['trail']);`, anon), 2);
check('filtro estado Carabobo', await sql(`select public.count_editions(p_states => array['Carabobo']);`, anon), 7);
check('filtro distancia ultra', await sql(`select public.count_editions(p_distances => array['ultra']);`, anon), 2);
check('filtro distancia 42K', await sql(`select public.count_editions(p_distances => array['42k']);`, anon), 1);
check('búsqueda sin acentos ("lecheria")', await sql(`select public.count_editions(p_query => 'lecheria');`, anon), 3);
check('búsqueda por organizador', await sql(`select public.count_editions(p_query => 'HIPEREVENTOS');`, anon), 4);
check('destacados', await sql(`select public.count_editions(p_featured_only => true);`, anon), 3);
check('paginación', await sql('select count(*) from public.search_editions(p_limit => 5, p_offset => 15);', anon), 5);
check('rango de fechas (dic 2026)', await sql(`select public.count_editions(p_from => '2026-12-01T00:00:00-04', p_to => '2027-01-01T00:00:00-04');`, anon), 11);
check('precio mínimo calculado', await sql(`select min_price_usd from public.edition_cards where slug = 'reto-impronta-2026';`, anon), '25.00');
check('grupos activos (todos los deportes)', await sql('select count(*) from public.run_club_cards;', anon), 12);
check('geom generado en venues', await sql('select count(*) from public.venues where geom is null;'), 0);
check(
  'PostGIS: run clubs a < 3 km de Plaza Francia',
  await sql(`select count(*) from public.recurring_sessions
             where extensions.st_dwithin(geom, extensions.st_makepoint(-66.8494, 10.4964)::extensions.geography, 3000);`),
  4,
);

// ---- Todos los deportes ----
check('18 deportes con categoría', await sql("select count(*) from public.sports where category is not null;", anon), 18);
check('categorías esperadas', await sql("select string_agg(distinct category, ',' order by category) from public.sports;", anon), 'combate,equipo,otros,raqueta,resistencia');
check('partidos: hay 10 con local y visitante', await sql("select count(*) from public.edition_cards where format = 'match' and home_team is not null and slug not like '%2026-10%';", anon), 10);
check('partido trae equipos y jornada', await sql("select home_team || ' | ' || away_team || ' | ' || round_label from public.edition_cards where slug = 'leones-vs-tiburones-2026-11-25';", anon), 'Leones del Caracas | Tiburones de La Guaira | Jornada 14');
check('entradas de un partido (races)', await sql("select jsonb_array_length(races) from public.edition_cards where slug = 'leones-vs-tiburones-2026-11-25';", anon), 3);
check('torneos', await sql("select count(*) from public.edition_cards where format = 'tournament';", anon), 7);
check('categoría equipo vía deportes', await sql("select public.count_editions(p_sports => array['futbol','beisbol','baloncesto','voleibol','futbol-sala','softbol']);", anon), 14);
check('filtro béisbol', await sql("select public.count_editions(p_sports => array['beisbol']);", anon), 5);
check('búsqueda por equipo ("tiburones")', await sql("select public.count_editions(p_query => 'tiburones');", anon), 1);
check('búsqueda por jornada ("clásico")', await sql("select public.count_editions(p_query => 'clasico');", anon), 2);
check('grupos de fútbol', await sql("select count(*) from public.run_club_cards where sport_slug = 'futbol';", anon), 1);
check('grupos de resistencia', await sql("select count(*) from public.run_club_cards where sport_category = 'resistencia';", anon), 7);
check('grupos sin deporte: ninguno', await sql('select count(*) from public.recurring_sessions where sport_id is null;'), 0);
await checkFails('partido con un solo equipo rechazado', () =>
  sql("update public.event_editions set home_team = 'Solo local', away_team = null where slug = 'leones-vs-tiburones-2026-11-25';"));
await checkFails('formato inválido rechazado', () => sql("update public.events set format = 'otro' where slug = 'lvbp-2026-27';"));
await checkFails('categoría inválida rechazada', () => sql("update public.sports set category = 'x' where slug = 'futbol';"));
await checkFails('anon NO modifica deportes', () => sql("update public.sports set category = 'otros';", anon));

// ---- Escrituras permitidas ----
await sql(`insert into public.click_events (edition_id, action, platform)
           select id, 'register_click', 'android' from public.edition_cards limit 1;`, anon);
console.log('✔ anon inserta click_events');
await sql(`insert into public.submissions (type, source, payload) values ('error_report', 'app', '{"message":"Cambió la hora"}');`, anon);
console.log('✔ anon inserta submissions');
await sql(`select public.register_push_token('device-12345678', 'ExponentPushToken[abc123]', 'android', array['caracas'], array['running','nope']);`, anon);
check('push token descarta deportes inválidos', await sql(`select sports from public.push_tokens where device_id = 'device-12345678';`), '{running}');
await sql(`select public.register_push_token('device-12345678', 'ExponentPushToken[xyz]', 'android', array['valencia'], array['trail']);`, anon);
check('push token hace upsert por device_id', await sql(`select count(*) || ':' || max(cities[1]) from public.push_tokens;`), '1:valencia');
check('waitlist nuevo → true', await sql(`select public.join_waitlist('Corredor@Example.com', 'ios', 'Caracas');`, anon), 't');
check('waitlist duplicado (mayúsculas) → false', await sql(`select public.join_waitlist('corredor@example.com', 'android');`, anon), 'f');
check('waitlist conserva ciudad y actualiza SO', await sql(`select device_os || ':' || city from public.waitlist_leads;`), 'android:Caracas');

// ---- Accesos prohibidos ----
await checkFails('anon NO lee push_tokens', () => sql('select * from public.push_tokens;', anon));
await checkFails('anon NO lee waitlist_leads', () => sql('select * from public.waitlist_leads;', anon));
await checkFails('anon NO lee submissions', () => sql('select * from public.submissions;', anon));
await checkFails('anon NO lee click_events', () => sql('select * from public.click_events;', anon));
await checkFails('anon NO inserta en waitlist directo', () =>
  sql(`insert into public.waitlist_leads (email, device_os) values ('x@y.co', 'ios');`, anon));
await checkFails('anon NO actualiza ediciones', () => sql(`update public.event_editions set title = 'x';`, anon));
await checkFails('anon NO borra eventos', () => sql('delete from public.events;', anon));
await checkFails('anon NO aprueba su propio submission', () =>
  sql(`insert into public.submissions (type, payload, status) values ('new_event', '{}', 'approved');`, anon));
await checkFails('click sin objetivo rechazado', () => sql(`insert into public.click_events (action) values ('map_open');`, anon));
await checkFails('token push inválido rechazado', () =>
  sql(`select public.register_push_token('device-99999999', 'not-a-token', 'ios');`, anon));
await checkFails('payload no-objeto rechazado', () =>
  sql(`insert into public.submissions (type, payload) values ('new_event', '[1,2]');`, anon));

// ---- Ingesta (cola de revisión): solo service_role ----
const svc = { role: 'service_role' };
const authed = { role: 'authenticated' };
check('fuentes iniciales de ingesta (solo "aptas")', await sql(`select string_agg(slug, ',' order by slug) from public.ingest_sources where enabled;`, svc), 'hipereventos,retosvenezuela');
check('RLS activo en ingest_*', await sql(`select bool_and(relrowsecurity) from pg_class where relname in ('ingest_sources', 'ingest_candidates');`), 't');

const hash1 = 'a'.repeat(64);
const hash2 = 'b'.repeat(64);
const mediaPayload = JSON.stringify({
  title: 'VI Edicion La Media Hipereventos - Copa Movistar',
  starts_at: '2026-11-29T07:00:00-04:00',
  registration_url: 'https://hipereventos.com/eventos/vi-edicion-la-media-hipereventos-copa-movistar',
});
const upsert = (url, hash, payload = mediaPayload) =>
  sql(`select public.ingest_upsert_candidate('hipereventos', '${url}', '${hash}', '${payload.replace(/'/g, "''")}'::jsonb);`, svc);
const U1 = 'https://hipereventos.com/eventos/vi-edicion-la-media-hipereventos-copa-movistar';

check('upsert nuevo → inserted', await upsert(U1, hash1), 'inserted');
check('candidato nuevo queda pending', await sql(`select status from public.ingest_candidates where source_url = '${U1}';`, svc), 'pending');
check('mismo hash → unchanged', await upsert(U1, hash1), 'unchanged');
check('mismo contenido en otra URL → duplicate', await upsert('https://hipereventos.com/eventos/otra-url', hash1), 'duplicate');
await sql(`update public.ingest_candidates set status = 'approved', reviewed_at = now() where source_url = '${U1}';`, svc);
check('cambio de contenido → updated', await upsert(U1, hash2), 'updated');
check('aprobado que cambia vuelve a pending', await sql(`select status from public.ingest_candidates where source_url = '${U1}';`, svc), 'pending');
await sql(`update public.ingest_candidates set status = 'rejected' where source_url = '${U1}';`, svc);
await upsert(U1, 'c'.repeat(64));
check('rechazado sigue rechazado aunque cambie', await sql(`select status from public.ingest_candidates where source_url = '${U1}';`, svc), 'rejected');
check(
  'empareja con edición existente por título y día',
  await sql(
    `select public.ingest_match_edition(jsonb_build_object('title', 'Reto Impronta', 'starts_at', starts_at)) = id
       from public.event_editions where slug = 'reto-impronta-2026';`,
    svc,
  ),
  't',
);
check('título vacío no empareja con todo', await sql(`select public.ingest_match_edition('{"title":"","starts_at":"2026-11-29T07:00:00-04:00"}'::jsonb) is null;`, svc), 't');
await checkFails('fuente inexistente rechazada', () => sql(`select public.ingest_upsert_candidate('nope', 'https://x.y/z', '${hash1}', '{}');`, svc));
await checkFails('hash inválido rechazado', () => sql(`insert into public.ingest_candidates (source_id, source_url, content_hash, payload) select id, 'https://x.y/1', 'xyz', '{}' from public.ingest_sources limit 1;`, svc));
await checkFails('source_url duplicada rechazada', () =>
  sql(`insert into public.ingest_candidates (source_id, source_url, content_hash, payload) select id, '${U1}', '${hash1}', '{}' from public.ingest_sources limit 1;`, svc));

for (const [who, opts] of [['anon', anon], ['authenticated', authed]]) {
  await checkFails(`${who} NO lee ingest_sources`, () => sql('select * from public.ingest_sources;', opts));
  await checkFails(`${who} NO lee ingest_candidates`, () => sql('select * from public.ingest_candidates;', opts));
  await checkFails(`${who} NO inserta candidatos`, () =>
    sql(`insert into public.ingest_candidates (source_id, source_url, content_hash, payload) select id, 'https://x.y/2', '${hash1}', '{}' from public.ingest_sources limit 1;`, opts));
  await checkFails(`${who} NO aprueba candidatos`, () => sql(`update public.ingest_candidates set status = 'approved';`, opts));
  await checkFails(`${who} NO desactiva fuentes`, () => sql('update public.ingest_sources set enabled = false;', opts));
  await checkFails(`${who} NO llama ingest_upsert_candidate`, () =>
    sql(`select public.ingest_upsert_candidate('hipereventos', 'https://x.y/3', '${hash1}', '{}');`, opts));
  await checkFails(`${who} NO llama ingest_match_edition`, () => sql(`select public.ingest_match_edition('{}');`, opts));
}
// Aunque alguien conceda SELECT por error, sin políticas RLS no se ve ninguna fila.
await db.exec('grant select on public.ingest_candidates to anon;');
check('grant accidental: RLS sigue ocultando filas', await sql('select count(*) from public.ingest_candidates;', anon), 0);
await db.exec('revoke select on public.ingest_candidates from anon;');

await db.close();

if (failures) {
  console.error(`\n${failures} aserción(es) fallaron`);
  process.exit(1);
}
console.log('\nSQL OK');
