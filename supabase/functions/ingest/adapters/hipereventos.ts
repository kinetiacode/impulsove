/**
 * Hipereventos (hipereventos.com) — Laravel + Inertia.js.
 * El HTML trae el estado de la página como JSON en `<div id="app" data-page="…">`.
 *   Listado: GET /eventos            → props.events (paginado: data, next_page_url)
 *   Ficha:   GET /eventos/{slug}     → props.event.race_modes[] (distance_km, final_price.usd)
 * Ver design/fuentes-ingesta.md.
 */
import {
  caracasIso,
  decodeEntities,
  guessLocation,
  guessSport,
  minPrice,
  normalizeTime,
} from '../lib/normalize.ts';
import type { Adapter, CollectContext, Fetcher, NormalizedEvent, NormalizedRace } from '../lib/types.ts';

const BASE = 'https://hipereventos.com';
const SLUG = 'hipereventos';
const MAX_PAGES = 5;

export interface HiperListItem {
  id: number | string;
  slug: string;
  title: string;
  date: string;
  time: string | null;
  place: string | null;
  categories: string[];
  priceUsd: number | null;
  isFree: boolean;
  isPast: boolean;
}

export interface HiperList {
  items: HiperListItem[];
  nextPageUrl: string | null;
}

export interface HiperDetail {
  races: NormalizedRace[];
  types: string[];
}

type Json = Record<string, unknown>;

export function parseInertiaPage(html: string): { component: string; props: Json } {
  const m = /\sdata-page="([^"]*)"/.exec(html);
  if (!m) throw new Error('hipereventos: no se encontró data-page (¿cambió el sitio?)');
  const page = JSON.parse(decodeEntities(m[1] ?? '')) as { component?: unknown; props?: unknown };
  if (typeof page.component !== 'string' || !page.props || typeof page.props !== 'object') {
    throw new Error('hipereventos: data-page sin component/props');
  }
  return { component: page.component, props: page.props as Json };
}

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

export function parseHipereventosList(html: string): HiperList {
  const { props } = parseInertiaPage(html);
  const events = props.events as { data?: unknown; next_page_url?: unknown } | unknown[] | undefined;
  const data = Array.isArray(events) ? events : Array.isArray(events?.data) ? events.data : null;
  if (!data) throw new Error('hipereventos: props.events sin datos');
  const items: HiperListItem[] = [];
  for (const raw of data as Json[]) {
    const slug = str(raw.slug);
    const title = str(raw.title);
    const date = str(raw.date);
    if (!slug || !title || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const pricing = (raw.pricing ?? {}) as Json;
    const categories = Array.isArray(raw.categories)
      ? (raw.categories as unknown[]).map(str).filter((c): c is string => !!c)
      : [str(raw.category)].filter((c): c is string => !!c);
    items.push({
      id: (raw.id as number | string) ?? slug,
      slug,
      title,
      date,
      time: normalizeTime(str(raw.time)),
      place: str(raw.place),
      categories,
      priceUsd: num(pricing.price_usd),
      isFree: pricing.is_free === true || (raw.features as Json | undefined)?.is_free === true,
      isPast: raw.is_past === true,
    });
  }
  const next = Array.isArray(events) ? null : str(events?.next_page_url);
  return { items, nextPageUrl: next };
}

/**
 * Hipereventos guarda el nombre de la modalidad sin la distancia ("Caminata") y su web la compone
 * ("Caminata 5K"). Replicamos eso para no publicar etiquetas ambiguas cuando hay varias distancias.
 */
export function withDistance(label: string, km: number | null): string {
  if (km == null || km <= 0 || /^general$/i.test(label.trim()) || /\d\s*(k|km|m|mi|millas?)\b/i.test(label)) return label;
  const text = km < 1 ? `${Math.round(km * 1000)} m` : `${String(km).replace('.', ',')}K`;
  return `${label} ${text}`;
}

export function parseHipereventosEvent(html: string): HiperDetail {
  const { props } = parseInertiaPage(html);
  const event = props.event as Json | undefined;
  if (!event) throw new Error('hipereventos: ficha sin props.event');
  const modes = Array.isArray(event.race_modes) ? (event.race_modes as Json[]) : [];
  const eventFree = (event.pricing as Json | undefined)?.is_free === true;
  const races: NormalizedRace[] = modes.map((m) => {
    const final = (m.final_price ?? {}) as Json;
    const pivot = (m.pivot ?? {}) as Json;
    const price = num(final.usd) ?? num(pivot.price_usd);
    const isFree = eventFree || price === 0;
    return {
      label: withDistance(str(m.label) ?? str(m.name) ?? 'General', num(m.distance_km)),
      distance_km: num(m.distance_km),
      price_usd: isFree ? 0 : price,
      is_free: isFree,
    };
  });
  const types = Array.isArray(event.types)
    ? (event.types as Json[]).map((t) => str(t.name)).filter((t): t is string => !!t)
    : [];
  return { races, types };
}

export function toNormalized(item: HiperListItem, detail: HiperDetail | null): NormalizedEvent {
  const url = `${BASE}/eventos/${item.slug}`;
  const races: NormalizedRace[] = detail?.races.length
    ? detail.races
    : [{ label: 'General', distance_km: null, price_usd: item.isFree ? 0 : item.priceUsd, is_free: item.isFree }];
  const { city, state } = guessLocation(item.place, item.title);
  return {
    source: SLUG,
    external_id: String(item.id),
    title: item.title,
    sport_guess: guessSport(...(detail?.types ?? []), ...item.categories, item.title),
    starts_at: caracasIso(item.date, item.time),
    date_local: item.date,
    time_local: item.time,
    venue_name: item.place,
    city,
    state,
    races,
    price_min_usd: minPrice(races),
    registration_url: url,
    source_url: url,
  };
}

export const hipereventos: Adapter = {
  slug: SLUG,
  async collect(fetcher: Fetcher, ctx: CollectContext): Promise<NormalizedEvent[]> {
    const items: HiperListItem[] = [];
    let next: string | null = `${BASE}/eventos`;
    for (let page = 0; next && page < MAX_PAGES; page++) {
      const list = parseHipereventosList(await fetcher.getText(next));
      items.push(...list.items);
      next = list.nextPageUrl && new URL(list.nextPageUrl).host === new URL(BASE).host ? list.nextPageUrl : null;
    }
    const seen = new Set<string>();
    const out: NormalizedEvent[] = [];
    for (const item of items) {
      if (item.isPast || item.date < ctx.today || seen.has(item.slug)) continue;
      seen.add(item.slug);
      let detail: HiperDetail | null = null;
      try {
        detail = parseHipereventosEvent(await fetcher.getText(`${BASE}/eventos/${item.slug}`));
      } catch (err) {
        // Sin ficha seguimos con los datos del listado; el revisor completará distancias.
        console.warn(`[hipereventos] ficha ${item.slug}: ${(err as Error).message}`);
      }
      out.push(toNormalized(item, detail));
    }
    return out;
  },
};
