import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Completa lat/lng de la sede de una edición recién aprobada, con Nominatim (OpenStreetMap).
 * "Mejor esfuerzo": una sola consulta, con límite de tiempo; si no hay resultado, la sede queda
 * sin pin. Política de uso: identificar el cliente y ≤ 1 petición/s.
 */
export async function geocodeEditionVenue(db: SupabaseClient, slug: string): Promise<void> {
  try {
    const { data } = await db.from('event_editions').select('venue:venues(id, name, city, state, lat)').eq('slug', slug).maybeSingle();
    const venue = (data as unknown as { venue: { id: string; name: string; city: string; state: string; lat: number | null } | null } | null)?.venue;
    // Sin sede o ya ubicada. Si la "sede" es solo la ciudad, el pin va en su centro y la interfaz
    // avisa que es aproximado (isApproximatePlace).
    if (!venue || venue.lat != null) return;

    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.search = new URLSearchParams({ q: [...new Set([venue.name, venue.city, venue.state])].join(', ') + ', Venezuela', format: 'json', limit: '1', countrycodes: 've' }).toString();
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ImpulsoVE/1.0 (+https://impulso.kinetiacode.com)' },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return;
    const [hit] = (await res.json()) as { lat: string; lon: string }[];
    const lat = Number(hit?.lat);
    const lng = Number(hit?.lon);
    if (!hit || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
    await db.from('venues').update({ lat, lng }).eq('id', venue.id);
  } catch {
    // El pin es opcional: nunca bloquea la aprobación.
  }
}
