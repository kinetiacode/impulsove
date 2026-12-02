#!/usr/bin/env node
/**
 * Valida migraciones + seed + RLS contra Postgres + PostGIS embebido (PGlite, sin Docker).
 *   pnpm db:check
 * Crea una base en memoria, emula los roles de Supabase (anon/authenticated/service_role),
 * aplica `supabase/migrations/*.sql` y `supabase/seed.sql`, y corre aserciones como `anon`.
 * No toca ningún proyecto de Supabase.
 *
 * Nota: las fechas del seed son relativas a hoy (pg_temp.seed_ts), así que los conteos no envejecen.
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
check('anon ve 17 ediciones vigentes', await sql('select public.count_editions();', anon), 17);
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
check('filtro gratis', await sql(`select public.count_editions(p_cost => 'free');`, anon), 2);
check('filtro pagos', await sql(`select public.count_editions(p_cost => 'paid');`, anon), 15);
check('filtro trail', await sql(`select public.count_editions(p_sports => array['trail']);`, anon), 2);
check('filtro estado Carabobo', await sql(`select public.count_editions(p_states => array['Carabobo']);`, anon), 2);
check('filtro distancia ultra', await sql(`select public.count_editions(p_distances => array['ultra']);`, anon), 2);
check('filtro distancia 42K', await sql(`select public.count_editions(p_distances => array['42k']);`, anon), 1);
check('búsqueda sin acentos ("lecheria")', await sql(`select public.count_editions(p_query => 'lecheria');`, anon), 2);
check('búsqueda por organizador', await sql(`select public.count_editions(p_query => 'HIPEREVENTOS');`, anon), 4);
check('destacados', await sql(`select public.count_editions(p_featured_only => true);`, anon), 2);
check('paginación', await sql('select count(*) from public.search_editions(p_limit => 5, p_offset => 15);', anon), 2);
// Ventana equivalente a dic-2026 visto desde el ancla del seed (28-nov-2026): días +3 a +34.
check('rango de fechas (ventana +3..+34 días)', await sql(`select public.count_editions(p_from => ((now() at time zone 'America/Caracas')::date + 3)::timestamp at time zone 'America/Caracas', p_to => ((now() at time zone 'America/Caracas')::date + 34)::timestamp at time zone 'America/Caracas');`, anon), 5);
check('precio mínimo calculado', await sql(`select min_price_usd from public.edition_cards where slug = 'reto-impronta-2026';`, anon), '25.00');
check('run clubs activos', await sql('select count(*) from public.run_club_cards;', anon), 7);
check('geom generado en venues', await sql('select count(*) from public.venues where geom is null;'), 0);
check(
  'PostGIS: run clubs a < 3 km de Plaza Francia',
  await sql(`select count(*) from public.recurring_sessions
             where extensions.st_dwithin(geom, extensions.st_makepoint(-66.8494, 10.4964)::extensions.geography, 3000);`),
  3,
);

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
await sql(`select public.join_waitlist('pais@example.com', 'android', null, null, 've');`, anon);
await sql(`select public.join_waitlist('pais@example.com', 'android');`, anon);
check('waitlist guarda y conserva el país', await sql(`select country from public.waitlist_leads where email = 'pais@example.com';`), 'VE');
await sql(`delete from public.waitlist_leads where email = 'pais@example.com';`);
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
check('fuentes iniciales de ingesta (solo "aptas")', await sql(`select string_agg(slug, ',' order by slug) from public.ingest_sources where enabled;`, svc), 'feveda,hipereventos,retosvenezuela');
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

// --- Revisión por enlace: aprobar / rechazar por token (migración ..._ingest_review) ---
const reviewPayload = (extra = {}) =>
  JSON.stringify({
    title: 'Gran Fondo Los Andes 2030',
    sport_guess: 'ciclismo',
    starts_at: '2030-03-09T06:30:00-04:00',
    venue_name: 'Plaza Bolívar de Mérida',
    city: 'Mérida',
    state: 'Mérida',
    // URL oficial distinta por título: si no, el emparejamiento lo trataría como la misma edición.
    registration_url: `https://ejemplo.org/${encodeURIComponent(extra.title ?? 'gran-fondo')}`,
    races: [
      { label: '60K', distance_km: 60, price_usd: 25, is_free: false },
      { label: 'Recreativa', distance_km: 20, price_usd: null, is_free: true },
    ],
    ...extra,
  });
const reviewHash = (n) => String(n).repeat(64).slice(0, 64);
async function newCandidate(n, payload) {
  const url = `https://ejemplo.org/candidato-${n}`;
  await sql(`select public.ingest_upsert_candidate('hipereventos', '${url}', '${reviewHash(n)}', '${payload.replace(/'/g, "''")}'::jsonb);`, svc);
  return await sql(`select review_token from public.ingest_candidates where source_url = '${url}';`, svc);
}
const call = async (fn, token) => JSON.parse(await sql(`select public.${fn}('${token}'::uuid)::text;`, svc));

const tNew = await newCandidate(1, reviewPayload());
check('candidato nuevo sin avisar', await sql(`select notified_at is null from public.ingest_candidates where review_token = '${tNew}';`, svc), 't');
const approved = await call('ingest_approve_candidate', tNew);
check('aprobar crea la edición', approved.result + ':' + approved.created, 'approved:true');
check('slug de la edición', approved.slug, 'gran-fondo-los-andes-2030');
check('edición publicada con sede', await sql(`select status || ':' || (venue_id is not null) from public.event_editions where slug = 'gran-fondo-los-andes-2030';`, svc), 'published:true');
check('modalidades creadas', await sql(`select count(*) from public.event_races r join public.event_editions e on e.id = r.edition_id where e.slug = 'gran-fondo-los-andes-2030';`, svc), 2);
check('modalidad gratis sin precio', await sql(`select bool_and(is_free and price_usd is null) from public.event_races r join public.event_editions e on e.id = r.edition_id where e.slug = 'gran-fondo-los-andes-2030' and r.label = 'Recreativa';`, svc), 't');
check('aparece en edition_cards (landing y app)', await sql(`select count(*) from public.edition_cards where slug = 'gran-fondo-los-andes-2030';`, svc), 1);
check('aprobar dos veces es idempotente', (await call('ingest_approve_candidate', tNew)).result, 'already_approved');
check('no se puede rechazar lo aprobado', (await call('ingest_reject_candidate', tNew)).result, 'already_approved');
check('no se duplica la edición', await sql(`select count(*) from public.event_editions where slug like 'gran-fondo-los-andes-2030%';`, svc), 1);

const tRej = await newCandidate(2, reviewPayload({ title: 'Evento Que No Va' }));
check('rechazar', (await call('ingest_reject_candidate', tRej)).result, 'rejected');
check('rechazar dos veces es idempotente', (await call('ingest_reject_candidate', tRej)).result, 'already_rejected');
check('rechazado no se puede aprobar', (await call('ingest_approve_candidate', tRej)).result, 'already_rejected');
check('rechazado no crea nada', await sql(`select count(*) from public.event_editions where title = 'Evento Que No Va';`, svc), 0);

const tNoSport = await newCandidate(3, reviewPayload({ title: 'Sin Deporte', sport_guess: null }));
check('sin deporte no se publica', (await call('ingest_approve_candidate', tNoSport)).result, 'needs_sport');
check('sin deporte sigue pendiente', await sql(`select status from public.ingest_candidates where review_token = '${tNoSport}';`, svc), 'pending');

const tBad = await newCandidate(4, reviewPayload({ title: 'Fecha Mala' }));
await sql(`update public.ingest_candidates set payload = jsonb_set(payload, '{starts_at}', '"no-es-fecha"') where review_token = '${tBad}';`, svc);
check('fecha inválida no se publica', (await call('ingest_approve_candidate', tBad)).result, 'invalid');
check('token desconocido', (await call('ingest_approve_candidate', '00000000-0000-4000-8000-000000000000')).result, 'not_found');

// Candidato que coincide con una edición existente (misma URL oficial): actualiza, no duplica.
const existing = (await sql(`select registration_url from public.event_editions where registration_url is not null order by starts_at limit 1;`, svc));
const before = await sql('select count(*) from public.event_editions;', svc);
const tUpd = await newCandidate(5, reviewPayload({ title: 'Titulo Actualizado Por La Fuente', registration_url: existing }));
const upd = await call('ingest_approve_candidate', tUpd);
check('coincidencia actualiza la edición existente', upd.result + ':' + upd.created, 'approved:false');
check('actualizar no crea ediciones', await sql('select count(*) from public.event_editions;', svc), before);
check('edición actualizada', await sql(`select count(*) from public.event_editions where title = 'Titulo Actualizado Por La Fuente' and registration_url = '${existing}';`, svc), 1);

// Si la fuente cambia un candidato ya avisado, se vuelve a avisar.
const tNote = await newCandidate(6, reviewPayload({ title: 'Para Avisar' }));
await sql(`update public.ingest_candidates set notified_at = now() where review_token = '${tNote}';`, svc);
await sql(
  `select public.ingest_upsert_candidate('hipereventos', 'https://ejemplo.org/candidato-6', '${'c'.repeat(64)}', '${reviewPayload({ title: 'Para Avisar (cambió)' }).replace(/'/g, "''")}'::jsonb);`,
  svc,
);
check('cambio en la fuente vuelve a avisar', await sql(`select notified_at is null from public.ingest_candidates where review_token = '${tNote}';`, svc), 't');

for (const [who, opts] of [['anon', anon], ['authenticated', authed]]) {
  await checkFails(`${who} NO aprueba por token`, () => sql(`select public.ingest_approve_candidate('${tNoSport}'::uuid);`, opts));
  await checkFails(`${who} NO rechaza por token`, () => sql(`select public.ingest_reject_candidate('${tNoSport}'::uuid);`, opts));
  await checkFails(`${who} NO lee review_token`, () => sql('select review_token from public.ingest_candidates;', opts));
}

// --- "Publica tu evento" entra a la cola de revisión (migración 20261201000004) ---
{
  const anonRole = { role: 'anon' };
  const payload = JSON.stringify({
    kind: 'new_event', title: 'Carrera Vecinos 2099', sport: 'otro', otherSport: 'Patinaje', date: '2099-03-14',
    city: 'Valencia', state: 'Carabobo', venue: 'Parque Fernando Peñalver', distances: '5K, 10 km', price: 'Desde $12,50',
    registrationUrl: 'https://ejemplo.org/vecinos', organizerName: 'Club Vecinos',
  });
  await sql("insert into public.submissions (type, source, payload, contact_info) values ('new_event', 'web', '" + payload + "'::jsonb, 'club@ejemplo.org');", anonRole);
  const cand = "select payload from public.ingest_candidates c join public.ingest_sources s on s.id = c.source_id where s.slug = 'comunidad'";
  check('submission → candidato pendiente de la fuente comunidad', await sql("select count(*) || ' ' || min(c.status::text) from public.ingest_candidates c join public.ingest_sources s on s.id = c.source_id where s.slug = 'comunidad';"), '1 pending');
  check('candidato: deporte "otro" pasa a otros', await sql(cand + " limit 1;").then(() => sql("select payload ->> 'sport_guess' from public.ingest_candidates c join public.ingest_sources s on s.id = c.source_id where s.slug = 'comunidad';")), 'otros');
  check('candidato: fecha con hora asumida de Caracas', await sql("select payload ->> 'starts_at' || ' ' || (payload ->> 'time_assumed') from public.ingest_candidates c join public.ingest_sources s on s.id = c.source_id where s.slug = 'comunidad';"), '2099-03-14T07:00:00-04:00 true');
  check('candidato: una modalidad por distancia con el precio', await sql("select string_agg((r ->> 'label') || '=' || (r ->> 'price_usd'), ' ' order by ord) from public.ingest_candidates c join public.ingest_sources s on s.id = c.source_id, jsonb_array_elements(c.payload -> 'races') with ordinality t(r, ord) where s.slug = 'comunidad';"), '5K=12.50 10K=12.50');
  check('candidato: guarda contacto', await sql("select payload ->> 'contact' from public.ingest_candidates c join public.ingest_sources s on s.id = c.source_id where s.slug = 'comunidad';"), 'club@ejemplo.org');
  const tok = await sql("select review_token from public.ingest_candidates c join public.ingest_sources s on s.id = c.source_id where s.slug = 'comunidad';");
  check('aprobar candidato de comunidad publica la edición', await sql("select (public.ingest_approve_candidate('" + tok + "'::uuid)) ->> 'result';"), 'approved');
  check('edición publicada con deporte otros', await sql("select s.slug from public.edition_cards ec join public.sports s on s.slug = ec.sport_slug where ec.title = 'Carrera Vecinos 2099';"), 'otros');
  // Un envío con fecha rota no debe romper el formulario.
  await sql("insert into public.submissions (type, source, payload) values ('new_event', 'web', '{\"kind\":\"new_event\",\"title\":\"X\",\"date\":\"no-es-fecha\"}'::jsonb);", anonRole);
  check('envío con datos raros no rompe el formulario', await sql("select count(*) from public.submissions where payload ->> 'title' = 'X';"), '1');
}

// --- Run clubs enviados por el formulario (migración 20261202000007) ---
{
  const payload = JSON.stringify({ kind: 'new_club', title: 'Club Nocturno Prueba', dayOfWeek: 4, time: '19:00', city: 'Caracas', state: 'Miranda', meetingPoint: 'Plaza de Prueba', instagram: '@club.prueba' });
  await sql("insert into public.submissions (type, source, payload, contact_info) values ('new_club', 'web', '" + payload + "'::jsonb, 'club@ejemplo.org');", { role: 'anon' });
  const tok = await sql("select review_token from public.ingest_candidates where payload ->> 'title' = 'Club Nocturno Prueba' and status = 'pending';");
  check('run club → candidato pendiente', tok.length > 0, true);
  const approve = "select public.ingest_approve_candidate('" + tok + "'::uuid) ->> 'result';";
  check('aprobar run club', await sql(approve, { role: 'service_role' }), 'approved');
  check('run club publicado', await sql("select day_of_week || ' ' || start_time || ' ' || instagram_handle from public.recurring_sessions where title = 'Club Nocturno Prueba';"), '4 19:00:00 club.prueba');
  check('aprobar dos veces no duplica', await sql(approve, { role: 'service_role' }), 'already_approved');
  await checkFails('anon NO aprueba run clubs', () => sql(approve, { role: 'anon' }));
}

await db.close();

if (failures) {
  console.error(`\n${failures} aserción(es) fallaron`);
  process.exit(1);
}
console.log('\nSQL OK');
