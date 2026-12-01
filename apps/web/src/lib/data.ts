import 'server-only';
import type { EditionCardRow, RunClubCardRow } from '@impulsove/shared';
import demo from '@impulsove/shared/demo';
import { cacheLife, cacheTag } from 'next/cache';
import { isDemoMode } from './env';
import { supabase } from './supabase';

/**
 * Lecturas públicas cacheadas (Cache Components). Las ediciones cambian poco: 1 hora de vida
 * y etiquetas para revalidar al aprobar cambios desde el panel.
 */

const demoEditions = demo.editions as unknown as EditionCardRow[];
const demoClubs = demo.clubs as unknown as RunClubCardRow[];

function normalize(row: EditionCardRow): EditionCardRow {
  return {
    ...row,
    min_price_usd: row.min_price_usd == null ? null : Number(row.min_price_usd),
    distances: (row.distances ?? []).map(Number),
    races: (row.races ?? []).map((r) => ({
      ...r,
      distance_km: r.distance_km == null ? null : Number(r.distance_km),
      price_usd: r.price_usd == null ? null : Number(r.price_usd),
    })),
  };
}

export async function getEditionBySlug(slug: string): Promise<EditionCardRow | null> {
  'use cache';
  cacheLife('hours');
  cacheTag('editions', `edition:${slug}`);

  const db = supabase();
  if (db) {
    const { data, error } = await db.from('edition_cards').select('*').eq('slug', slug).maybeSingle();
    if (error) throw new Error(`No se pudo leer la edición: ${error.message}`);
    return data ? normalize(data as EditionCardRow) : null;
  }
  if (isDemoMode) return demoEditions.find((e) => e.slug === slug) ?? null;
  return null;
}

/** Próximas ediciones publicadas (la BD aplica "desde hoy en Caracas"). */
export async function getUpcomingEditions(limit = 8): Promise<EditionCardRow[]> {
  'use cache';
  cacheLife('hours');
  cacheTag('editions');

  const db = supabase();
  if (db) {
    const { data, error } = await db.rpc('search_editions', { p_limit: limit, p_offset: 0 });
    if (error) throw new Error(`No se pudo leer el calendario: ${error.message}`);
    return (data ?? []).map(normalize);
  }
  if (isDemoMode) {
    // En demo filtramos por fecha del dataset relativa al momento de generación del caché.
    const now = Date.now() - 24 * 3_600_000;
    return demoEditions
      .filter((e) => e.status === 'published' && Date.parse(e.starts_at) >= now)
      .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
      .slice(0, limit);
  }
  return [];
}

/** Slugs a prerenderizar en el build (los próximos eventos más compartidos). */
export async function getPrerenderSlugs(): Promise<string[]> {
  const rows = await getUpcomingEditions(30).catch(() => []);
  return rows.map((e) => e.slug);
}

export interface Stats {
  events: number;
  /** Eventos deportivos gratuitos: ediciones 100 % gratis + run clubs (gratuitos por definición). */
  free: number;
  cities: number;
}

/** Cifras reales para la landing (no números inventados). */
export async function getStats(): Promise<Stats | null> {
  'use cache';
  cacheLife('hours');
  cacheTag('editions', 'clubs');

  const db = supabase();
  if (db) {
    const [count, freeEditions, clubs, cities] = await Promise.all([
      db.rpc('count_editions', {}),
      db.rpc('count_editions', { p_cost: 'free' }),
      db.from('run_club_cards').select('id', { count: 'exact', head: true }),
      db.rpc('search_editions', { p_limit: 100, p_offset: 0 }),
    ]);
    if (count.error || freeEditions.error || clubs.error || cities.error) return null;
    return {
      events: count.data ?? 0,
      free: (freeEditions.data ?? 0) + (clubs.count ?? 0),
      cities: new Set((cities.data ?? []).map((e) => e.city).filter(Boolean)).size,
    };
  }
  if (isDemoMode) {
    const upcoming = await getUpcomingEditions(100);
    return {
      events: upcoming.length,
      free: upcoming.filter((e) => e.is_free).length + demoClubs.length,
      cities: new Set(upcoming.map((e) => e.city)).size,
    };
  }
  return null;
}
