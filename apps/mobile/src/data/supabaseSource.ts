import type { EditionCardRow, RunClubCardRow } from '@impulsove/shared';
import { supabase } from '@/lib/supabase';
import { DataError, type DataSource } from './source';

function client() {
  if (!supabase) throw new DataError('Supabase no está configurado', 'config');
  return supabase;
}

function fail(error: { message: string } | null): never {
  const msg = error?.message ?? 'Error desconocido';
  throw new DataError(msg, /fetch|network|timeout/i.test(msg) ? 'network' : 'server');
}

/** Normaliza numéricos que PostgREST puede devolver como string (numeric). */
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

export const supabaseSource: DataSource = {
  kind: 'supabase',

  async searchEditions(args, limit, offset) {
    const { data, error } = await client().rpc('search_editions', { ...args, p_limit: limit, p_offset: offset });
    if (error) fail(error);
    return (data ?? []).map(normalize);
  },

  async countEditions(args) {
    const { data, error } = await client().rpc('count_editions', args);
    if (error) fail(error);
    return data ?? 0;
  },

  async getEditionBySlug(slug) {
    const { data, error } = await client().from('edition_cards').select('*').eq('slug', slug).maybeSingle();
    if (error) fail(error);
    return data ? normalize(data as EditionCardRow) : null;
  },

  async getEditionsByIds(ids) {
    if (ids.length === 0) return [];
    const { data, error } = await client().from('edition_cards').select('*').in('id', ids);
    if (error) fail(error);
    return ((data ?? []) as EditionCardRow[]).map(normalize);
  },

  async getRunClubs() {
    const { data, error } = await client()
      .from('run_club_cards')
      .select('*')
      .order('day_of_week')
      .order('start_time');
    if (error) fail(error);
    return (data ?? []) as RunClubCardRow[];
  },

  async trackClick({ action, editionId, sessionId, organizerId, platform }) {
    const { error } = await client().from('click_events').insert({
      action,
      edition_id: editionId ?? null,
      recurring_session_id: sessionId ?? null,
      organizer_id: organizerId ?? null,
      platform,
    });
    if (error) fail(error);
  },

  async submit({ type, payload, editionId, sessionId, contact }) {
    const { error } = await client().from('submissions').insert({
      type,
      source: 'app',
      payload,
      related_edition_id: editionId ?? null,
      related_session_id: sessionId ?? null,
      contact_info: contact ?? null,
    });
    if (error) fail(error);
  },

  async registerPushToken({ deviceId, token, platform, cities, sports, enabled }) {
    const { error } = await client().rpc('register_push_token', {
      p_device_id: deviceId,
      p_token: token,
      p_platform: platform,
      p_cities: cities,
      p_sports: sports,
      p_is_enabled: enabled,
    });
    if (error) fail(error);
  },
};
