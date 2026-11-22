/**
 * Retos Venezuela (www.retosvenezuela.com) — WordPress + WooCommerce + Elementor.
 *   Listado GET /eventos/:
 *     1. Pestañas "CALENDARIO {año}": `<h4>DOM 13 - SANTA CORRE</h4>` por evento (mes = pestaña).
 *     2. Banners con contador `data-end-date="YYYY-MM-DD HH:MM"` + enlace "VER MÁS" a la ficha.
 *        El widget dice `data-timezone="GMT"` pero las horas son locales → se leen en Caracas.
 *   Ficha: modalidades con precio en USD (`<span class="rvusd-ref">$35,00</span>`) en dos
 *   plantillas: `rvho__lkm` y la grilla de productos `wd-entities-title`.
 * Ver design/fuentes-ingesta.md.
 */
import {
  caracasIso,
  decodeEntities,
  guessLocation,
  guessSport,
  minPrice,
  parseDistanceKm,
  parseUsd,
  slugify,
  stripTags,
} from '../lib/normalize.ts';
import type { Adapter, CollectContext, Fetcher, NormalizedEvent, NormalizedRace } from '../lib/types.ts';

const ORIGIN = 'https://www.retosvenezuela.com';
const LIST_URL = `${ORIGIN}/eventos/`;
const SLUG = 'retosvenezuela';

const MONTHS: Record<string, number> = {
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7,
  agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
};

/** Rutas del sitio que no son fichas de evento. */
const NON_EVENT_PATHS = /^\/(?:$|eventos|mi-cuenta|carrito|producto|wp-|feed|comments|ranking|retos|quienes-somos|centro-de-contacto|web-mychips|seguros-horizonte|xmlrpc)/;

/** Productos que no son inscripciones. */
const MERCH = /franela|camisa|gorra|medalla|grabado|bolso|tote|seguro|donaci|parking|estacionamiento|foto/i;

export interface RetosCalendarEntry {
  date: string;
  title: string;
}

export interface RetosBanner {
  date: string;
  time: string | null;
  url: string;
}

export function parseRetosCalendar(html: string): RetosCalendarEntry[] {
  const start = html.search(/CALENDARIO\s+\d{4}/);
  if (start < 0) throw new Error('retosvenezuela: no se encontró "CALENDARIO {año}" (¿cambió el sitio?)');
  let year = Number(/CALENDARIO\s+(\d{4})/.exec(html.slice(start))![1]);
  const block = html.slice(start);

  const months = [...block.matchAll(/wd-tabs-title[^>]*>([^<]+)</g)]
    .map((m) => MONTHS[decodeEntities(m[1] ?? '').trim().toLowerCase()])
    .filter((m): m is number => !!m);
  const contents = block.split(/class="wd-tab-content\b/).slice(1);
  if (!months.length || contents.length < months.length) {
    throw new Error('retosvenezuela: pestañas del calendario incompletas');
  }

  const out: RetosCalendarEntry[] = [];
  let prevMonth = 0;
  months.forEach((month, i) => {
    if (month < prevMonth) year++; // p. ej. DICIEMBRE → ENERO
    prevMonth = month;
    for (const h of (contents[i] ?? '').matchAll(/<h4[^>]*>([\s\S]*?)<\/h4>/g)) {
      const text = stripTags(h[1] ?? '');
      const m = /^(?:[A-ZÁÉÍÓÚ]{2,4}\.?\s+)?(\d{1,2})\s*[-–—:]\s*(.+)$/i.exec(text);
      if (!m) continue;
      const day = Number(m[1]);
      if (day < 1 || day > 31) continue;
      out.push({
        date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        title: (m[2] ?? '').trim(),
      });
    }
  });
  return out;
}

export function parseRetosBanners(html: string): RetosBanner[] {
  const out: RetosBanner[] = [];
  const re = /data-end-date="(\d{4}-\d{2}-\d{2})(?:\s+(\d{1,2}:\d{2}))?"/g;
  const hits = [...html.matchAll(re)];
  hits.forEach((hit, i) => {
    const end = hits[i + 1]?.index ?? html.length;
    const segment = html.slice(hit.index, end);
    const href = [...segment.matchAll(/href="([^"]+)"/g)]
      .map((m) => absolutize(decodeEntities(m[1] ?? '')))
      .find((u): u is string => !!u && isEventUrl(u));
    if (!href) return;
    out.push({ date: hit[1] ?? '', time: hit[2] ? hit[2].padStart(5, '0') : null, url: href });
  });
  return out;
}

/** Enlaces internos que parecen fichas de evento (menú, banners…). */
export function parseRetosEventLinks(html: string): string[] {
  const set = new Set<string>();
  for (const m of html.matchAll(/href="([^"#]+)"/g)) {
    const u = absolutize(decodeEntities(m[1] ?? ''));
    if (u && isEventUrl(u)) set.add(u);
  }
  return [...set];
}

export function parseRetosEventPage(html: string): { title: string | null; races: NormalizedRace[] } {
  const titleTag = /<title>([^<]*)<\/title>/i.exec(html);
  const title = titleTag ? (decodeEntities(titleTag[1] ?? '').split('|')[0] ?? '').trim() || null : null;

  const names = [
    ...html.matchAll(/class="rvho__lkm"[^>]*>([\s\S]*?)<\/span>/g),
    ...html.matchAll(/class="wd-entities-title"[^>]*>([\s\S]*?)<\/h3>/g),
  ]
    .map((m) => ({ index: m.index, label: stripTags(m[1] ?? '') }))
    .filter((n) => n.label)
    .sort((a, b) => a.index - b.index);

  const races: NormalizedRace[] = [];
  const seen = new Set<string>();
  names.forEach((n, i) => {
    const end = names[i + 1]?.index ?? Math.min(html.length, n.index + 4000);
    const price = /class="rvusd-ref"[^>]*>([^<]*)</.exec(html.slice(n.index, end));
    if (!price || MERCH.test(n.label) || seen.has(n.label)) return;
    seen.add(n.label);
    const usd = parseUsd(stripTags(price[1] ?? ''));
    const isFree = usd === 0 || /gratis|gratuit/i.test(n.label);
    races.push({ label: n.label, distance_km: parseDistanceKm(n.label), price_usd: isFree ? 0 : usd, is_free: isFree });
  });
  return { title, races };
}

/** Une calendario + banners + enlaces del menú en una lista de eventos (sin fichas aún). */
export function mergeRetosListing(
  calendar: RetosCalendarEntry[],
  banners: RetosBanner[],
  links: string[],
): { date: string; time: string | null; title: string | null; url: string | null }[] {
  const out: { date: string; time: string | null; title: string | null; url: string | null }[] = [];
  const usedBanners = new Set<RetosBanner>();

  for (const entry of calendar) {
    const banner = banners.find((b) => b.date === entry.date && !usedBanners.has(b));
    if (banner) usedBanners.add(banner);
    out.push({
      date: entry.date,
      time: banner?.time ?? null,
      title: entry.title,
      url: banner?.url ?? matchLinkByTitle(entry.title, links),
    });
  }
  for (const banner of banners) {
    if (usedBanners.has(banner) || out.some((o) => o.url === banner.url)) continue;
    out.push({ date: banner.date, time: banner.time, title: null, url: banner.url });
  }
  return out;
}

function matchLinkByTitle(title: string, links: string[]): string | null {
  const t = slugify(title);
  if (t.length < 4) return null;
  for (const link of links) {
    const slug = new URL(link).pathname.replace(/^\/|\/$/g, '');
    if (slug === t || slug.startsWith(`${t}-`) || t.startsWith(`${slug}-`)) return link;
  }
  return null;
}

function absolutize(href: string): string | null {
  try {
    const u = new URL(href, ORIGIN);
    if (u.host !== new URL(ORIGIN).host) return null;
    u.hash = '';
    u.search = '';
    return u.toString();
  } catch {
    return null;
  }
}

function isEventUrl(url: string): boolean {
  const path = new URL(url).pathname;
  return /^\/[a-z0-9-]+\/$/.test(path) && !NON_EVENT_PATHS.test(path);
}

function titleCase(s: string): string {
  // "SANTA CORRE" → "Santa Corre"; respeta títulos ya mixtos ("10K Higuerote RUN").
  return s === s.toUpperCase() ? s.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, sp, c: string) => sp + c.toUpperCase()) : s;
}

export const retosvenezuela: Adapter = {
  slug: SLUG,
  async collect(fetcher: Fetcher, ctx: CollectContext): Promise<NormalizedEvent[]> {
    const html = await fetcher.getText(LIST_URL);
    const listing = mergeRetosListing(parseRetosCalendar(html), parseRetosBanners(html), parseRetosEventLinks(html));
    const out: NormalizedEvent[] = [];
    const seenUrls = new Set<string>();

    for (const item of listing) {
      if (item.date < ctx.today) continue;
      let pageTitle: string | null = null;
      let races: NormalizedRace[] = [];
      if (item.url && !seenUrls.has(item.url)) {
        try {
          const page = parseRetosEventPage(await fetcher.getText(item.url));
          pageTitle = page.title;
          races = page.races;
        } catch (err) {
          console.warn(`[retosvenezuela] ficha ${item.url}: ${(err as Error).message}`);
        }
      }
      const title = titleCase(item.title ?? pageTitle ?? '');
      if (!title) continue;
      // Sin ficha propia: URL sintética estable para el candidato; el enlace oficial es el calendario.
      const sourceUrl = item.url && !seenUrls.has(item.url) ? item.url : `${LIST_URL}#${item.date}-${slugify(title)}`;
      if (item.url) seenUrls.add(item.url);
      const { city, state } = guessLocation(title, pageTitle);
      out.push({
        source: SLUG,
        external_id: item.url ? new URL(item.url).pathname.replace(/\//g, '') : `${item.date}-${slugify(title)}`,
        title,
        sport_guess: guessSport(title, pageTitle, ...races.map((r) => r.label)),
        starts_at: caracasIso(item.date, item.time),
        date_local: item.date,
        time_local: item.time,
        venue_name: null,
        city,
        state,
        races,
        price_min_usd: minPrice(races),
        registration_url: item.url ?? LIST_URL,
        source_url: sourceUrl,
      });
    }
    return out;
  },
};
