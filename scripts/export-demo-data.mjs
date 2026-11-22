#!/usr/bin/env node
/**
 * Genera `packages/shared/demo/demo-data.json` ejecutando migraciones + seed en PGlite
 * y exportando las vistas `edition_cards` y `run_club_cards` tal como las vería `anon`.
 * Lo usan la app y la web SOLO en desarrollo cuando no hay variables de Supabase.
 *   node scripts/export-demo-data.mjs
 */
import { PGlite } from '@electric-sql/pglite';
import { unaccent } from '@electric-sql/pglite/contrib/unaccent';
import { postgis } from '@electric-sql/pglite-postgis';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const db = await PGlite.create({ extensions: { postgis, unaccent } });

await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
`);
const migDir = join(root, 'supabase', 'migrations');
for (const f of readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort()) {
  await db.exec(readFileSync(join(migDir, f), 'utf8'));
}
await db.exec('grant usage on schema extensions to anon, authenticated, service_role;');
await db.exec(readFileSync(join(root, 'supabase', 'seed.sql'), 'utf8'));

await db.exec('set role anon;');
const num = (v) => (v == null ? null : Number(v));
const editions = (await db.query('select * from public.edition_cards order by starts_at, id')).rows.map((r) => ({
  ...r,
  starts_at: new Date(r.starts_at).toISOString(),
  ends_at: r.ends_at ? new Date(r.ends_at).toISOString() : null,
  last_verified_at: new Date(r.last_verified_at).toISOString(),
  min_price_usd: num(r.min_price_usd),
  distances: (r.distances ?? []).map(Number),
  races: (r.races ?? []).map((x) => ({ ...x, distance_km: num(x.distance_km), price_usd: num(x.price_usd) })),
}));
const clubs = (await db.query('select * from public.run_club_cards order by day_of_week, start_time')).rows.map((r) => ({
  ...r,
  last_verified_at: new Date(r.last_verified_at).toISOString(),
}));
await db.close();

const out = join(root, 'packages', 'shared', 'demo', 'demo-data.json');
writeFileSync(out, JSON.stringify({ generatedAt: new Date().toISOString(), editions, clubs }, null, 2) + '\n');
console.log(`demo-data.json: ${editions.length} ediciones, ${clubs.length} run clubs`);
