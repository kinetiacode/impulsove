import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

/** Lecturas del panel con la clave de servicio. Llamar SOLO después de comprobar `isAdmin()`. */
export const CLICK_ACTIONS = [
  ['register_click', 'Clics a inscripción'],
  ['whatsapp_share', 'Compartidos por WhatsApp'],
  ['calendar_save', 'Guardados en calendario'],
  ['map_open', 'Aperturas de mapa'],
  ['instagram_click', 'Clics a Instagram'],
] as const;

export interface Lead { email: string; device_os: string; city: string | null; country: string | null; created_at: string }
export interface Pending { review_token: string; first_seen_at: string; matched_edition_id: string | null; payload: { title?: string; starts_at?: string }; source: { name: string } | null }
export interface Published { slug: string; title: string; starts_at: string; status: string }
export interface Submission { id: string; type: string; source: string; status: string; created_at: string; contact_info: string | null; payload: { title?: string; name?: string; message?: string; city?: string } }
export interface SourceRow { name: string; enabled: boolean; last_run_at: string | null; last_status: string | null }

export async function loadPanel(db: SupabaseClient) {
  const count = async (table: string, filter?: [string, string | boolean]) => {
    let q = db.from(table).select('*', { count: 'exact', head: true });
    if (filter) q = q.eq(filter[0], filter[1]);
    const { count: n, error } = await q;
    if (error) throw new Error(`${table}: ${error.message}`);
    return n ?? 0;
  };
  const rows = async <T>(query: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> => {
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as T[];
  };
  const now = new Date().toISOString();

  const [pending, approved, rejected, published, upcoming, waitlist, android, ios, submissions, devices, clicks, pendingRows, publishedRows, leads, submissionRows, sources] =
    await Promise.all([
      count('ingest_candidates', ['status', 'pending']),
      count('ingest_candidates', ['status', 'approved']),
      count('ingest_candidates', ['status', 'rejected']),
      count('event_editions', ['status', 'published']),
      db.from('event_editions').select('*', { count: 'exact', head: true }).eq('status', 'published').gte('starts_at', now).then((r) => r.count ?? 0),
      count('waitlist_leads'),
      count('waitlist_leads', ['device_os', 'android']),
      count('waitlist_leads', ['device_os', 'ios']),
      count('submissions'),
      count('push_tokens'),
      Promise.all(CLICK_ACTIONS.map(async ([action, label]) => ({ label, n: await count('click_events', ['action', action]) }))),
      rows<Pending>(db.from('ingest_candidates').select('review_token, first_seen_at, matched_edition_id, payload, source:ingest_sources(name)').eq('status', 'pending').order('first_seen_at', { ascending: false }).limit(50)),
      rows<Published>(db.from('event_editions').select('slug, title, starts_at, status').order('starts_at', { ascending: false }).limit(50)),
      rows<Lead>(db.from('waitlist_leads').select('email, device_os, city, country, created_at').order('created_at', { ascending: false }).limit(500)),
      rows<Submission>(db.from('submissions').select('id, type, source, status, created_at, contact_info, payload').order('created_at', { ascending: false }).limit(30)),
      rows<SourceRow>(db.from('ingest_sources').select('name, enabled, last_run_at, last_status').order('name')),
    ]);

  return {
    totals: { pending, approved, rejected, published, upcoming, waitlist, android, ios, submissions, devices },
    clicks,
    pendingRows,
    publishedRows,
    leads,
    submissionRows,
    sources,
  };
}

export type PanelData = Awaited<ReturnType<typeof loadPanel>>;
