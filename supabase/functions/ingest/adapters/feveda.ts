/**
 * FEVEDA (Federación Venezolana de Deportes Acuáticos): lee el calendario publicado como datos
 * estructurados (JSON-LD) en su página de resultados. Una sola petición al día.
 * Son competencias federadas: el enlace lleva a la información oficial, no a una inscripción.
 */
import { caracasIso, guessLocation, guessSport } from '../lib/normalize.ts';
import type { Adapter, CollectContext, Fetcher, NormalizedEvent, SportGuess } from '../lib/types.ts';

const SLUG = 'feveda';
export const FEVEDA_URL = 'https://feveda.org/resultados/';

type Json = Record<string, unknown>;

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

/** Recorre todos los bloques JSON-LD y devuelve los objetos de tipo evento con fecha. */
function jsonLdEvents(html: string): Json[] {
  const out: Json[] = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== 'object') return;
    const o = node as Json;
    if (/Event/.test(String(o['@type'])) && str(o.startDate) && str(o.name)) out.push(o);
    Object.values(o).forEach(walk);
  };
  for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      walk(JSON.parse(m[1] ?? ''));
    } catch {
      // Un bloque mal formado no invalida los demás.
    }
  }
  return out;
}

const anchor = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

/** La federación cubre varias disciplinas: clavados, polo y artística no son "natación". */
function aquaticSport(texts: (string | null)[]): SportGuess {
  const all = texts.filter(Boolean).join(' ');
  if (/clavado|polo acu|art[ií]stica/i.test(all)) return 'otros';
  const guess = guessSport(...texts);
  return guess === 'triatlon' ? 'triatlon' : 'natacion';
}

export function parseFeveda(html: string, today: string): NormalizedEvent[] {
  const seen = new Set<string>();
  const out: NormalizedEvent[] = [];
  for (const e of jsonLdEvents(html)) {
    const title = str(e.name)!;
    const date = str(e.startDate)!.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today) continue;
    const id = `${anchor(title)}-${date}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const place = (e.location ?? {}) as Json;
    const address = (place.address ?? {}) as Json;
    const venue = str(place.name);
    const locality = str(address.addressLocality);
    const known = guessLocation(locality, venue, str(e.description), title);

    // URL única por evento: varias competencias comparten la misma página.
    const page = str(e.url);
    const url = page && page.startsWith('https://feveda.org/') ? page : `${FEVEDA_URL}#${id}`;

    out.push({
      source: SLUG,
      external_id: id,
      title,
      sport_guess: aquaticSport([str(e.sport), title, str(e.description)]),
      starts_at: caracasIso(date, null),
      date_local: date,
      time_local: null,
      venue_name: venue,
      city: known.city ?? locality,
      state: known.state ?? str(address.addressRegion),
      races: [{ label: 'General', distance_km: null, price_usd: null, is_free: false }],
      price_min_usd: null,
      registration_url: url,
      source_url: url,
    });
  }
  return out;
}

export const feveda: Adapter = {
  slug: SLUG,
  async collect(fetcher: Fetcher, ctx: CollectContext): Promise<NormalizedEvent[]> {
    return parseFeveda(await fetcher.getText(FEVEDA_URL), ctx.today);
  },
};
