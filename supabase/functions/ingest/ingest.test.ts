/**
 * Tests de la ingesta — sin red: todo sale de ./fixtures (HTML real reducido, capturado 2026-11-22).
 *   pnpm test:ingest   (Node ≥ 22.18 ejecuta TypeScript nativo; también corre con `deno test`)
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
  hipereventos,
  parseHipereventosEvent,
  parseHipereventosList,
  toNormalized,
  withDistance,
} from './adapters/hipereventos.ts';
import {
  mergeRetosListing,
  parseRetosBanners,
  parseRetosCalendar,
  parseRetosEventLinks,
  parseRetosEventPage,
  retosvenezuela,
} from './adapters/retosvenezuela.ts';
import { feveda, parseFeveda } from './adapters/feveda.ts';
import { ADAPTERS } from './adapters/index.ts';
import type { IngestDb, IngestSourceRow, UpsertResult } from './lib/db.ts';
import { botUserAgent, PoliteFetcher, RobotsDisallowedError, USER_AGENT } from './lib/http.ts';
import {
  caracasIso,
  caracasToday,
  contentHash,
  guessLocation,
  guessSport,
  parseDistanceKm,
  parseUsd,
  stableStringify,
} from './lib/normalize.ts';
import { buildReviewEmail, mailConfigFromEnv, MAX_PER_EMAIL, notifyReviewers, type PendingCandidate } from './lib/notify.ts';
import { parseRobots } from './lib/robots.ts';
import { runIngest, type SourceReport } from './lib/run.ts';
import type { Fetcher, NormalizedEvent } from './lib/types.ts';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const TODAY = '2026-11-22';

/** Fetcher en memoria: URL → fixture; cualquier otra URL falla como 404. */
function fixtureFetcher(map: Record<string, string>): Fetcher & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    async getText(url: string) {
      calls.push(url);
      const name = map[url];
      if (!name) throw new Error(`HTTP 404 en ${url}`);
      return fixture(name);
    },
  };
}

const HIPER_MAP = {
  'https://hipereventos.com/eventos': 'hipereventos-list.html',
  'https://hipereventos.com/eventos/vi-edicion-la-media-hipereventos-copa-movistar': 'hipereventos-show-la-media.html',
  'https://hipereventos.com/eventos/fitness-tour-caracas-2026': 'hipereventos-show-fitness-tour.html',
};
const RETOS_MAP = {
  'https://www.retosvenezuela.com/eventos/': 'retos-eventos.html',
  'https://www.retosvenezuela.com/santa-corre/': 'retos-santa-corre.html',
  'https://www.retosvenezuela.com/10k-higuerote-run/': 'retos-10k-higuerote.html',
};

// ---------------------------------------------------------------------------
describe('normalize', () => {
  it('fecha/hora en America/Caracas (UTC-4)', () => {
    assert.equal(caracasIso('2026-11-29', '07:00'), '2026-11-29T07:00:00-04:00');
    assert.equal(caracasIso('2026-12-05', '6:30'), '2026-12-05T06:30:00-04:00');
    assert.equal(caracasIso('2026-12-13', null), '2026-12-13T00:00:00-04:00');
    assert.equal(new Date(caracasIso('2026-11-29', '07:00')).toISOString(), '2026-11-29T11:00:00.000Z');
    // 23:30 del 21 en Caracas = 03:30Z del 22 → "hoy" sigue siendo el 21.
    assert.equal(caracasToday(new Date('2026-11-22T03:30:00Z')), '2026-11-21');
    assert.equal(caracasToday(new Date('2026-11-22T04:00:00Z')), '2026-11-22');
  });

  it('distancias y precios', () => {
    assert.equal(parseDistanceKm('Higuerote RUN 10K Estándar'), 10);
    assert.equal(parseDistanceKm('Media 21,1 km'), 21.1);
    assert.equal(parseDistanceKm('Santa - Caminata'), null);
    assert.equal(parseUsd('$35,00'), 35);
    assert.equal(parseUsd('$1.250,50'), 1250.5);
    assert.equal(parseUsd('50.00'), 50);
  });

  it('ubicación por diccionario', () => {
    assert.deepEqual(guessLocation('Av. Rio de Janeiro, Las Mercedes'), { city: 'Caracas', state: 'Miranda' });
    assert.deepEqual(guessLocation('Estadio Universitario de Caracas'), { city: 'Caracas', state: 'Distrito Capital' });
    assert.deepEqual(guessLocation('Sitio desconocido'), { city: null, state: null });
  });

  it('hash estable: no depende del orden de claves ni de la URL en la fuente', async () => {
    assert.equal(stableStringify({ b: 1, a: [2, { d: 1, c: 2 }] }), '{"a":[2,{"c":2,"d":1}],"b":1}');
    const ev = toNormalized(parseHipereventosList(fixture('hipereventos-list.html')).items[0]!, null);
    const h1 = await contentHash(ev);
    const h2 = await contentHash({ ...ev, source_url: 'https://otra.url/x', external_id: 'x' });
    const h3 = await contentHash({ ...ev, title: `${ev.title} (cambio)` });
    assert.match(h1, /^[0-9a-f]{64}$/);
    assert.equal(h1, h2);
    assert.notEqual(h1, h3);
  });
});

// ---------------------------------------------------------------------------
describe('robots.txt', () => {
  it('Disallow vacío (hipereventos.com) permite todo', () => {
    const p = parseRobots('User-agent: *\nDisallow:\n', 'RutaVE-bot');
    assert.equal(p.isAllowed('/eventos'), true);
  });

  it('reglas de retosvenezuela.com', () => {
    const p = parseRobots(
      [
        'User-agent: *',
        'Disallow: /wp-admin/',
        'Allow: /wp-admin/admin-ajax.php',
        'Disallow: /*?add-to-cart=',
        'Disallow: /*action=rav_cert',
        '',
        'Sitemap: https://www.retosvenezuela.com/wp-sitemap.xml',
      ].join('\n'),
      'RutaVE-bot',
    );
    assert.equal(p.isAllowed('/eventos/'), true);
    assert.equal(p.isAllowed('/santa-corre/'), true);
    assert.equal(p.isAllowed('/wp-admin/options.php'), false);
    assert.equal(p.isAllowed('/wp-admin/admin-ajax.php'), true);
    assert.equal(p.isAllowed('/producto/x/?add-to-cart=12'), false);
  });

  it('un grupo específico para RutaVE-bot tiene prioridad sobre *', () => {
    const p = parseRobots('User-agent: *\nDisallow:\n\nUser-agent: rutave-bot\nDisallow: /privado\nAllow: /privado/publico$\n', 'RutaVE-bot');
    assert.equal(p.isAllowed('/eventos'), true);
    assert.equal(p.isAllowed('/privado/x'), false);
    assert.equal(p.isAllowed('/privado/publico'), true);
    assert.equal(p.isAllowed('/privado/publico/otro'), false);
  });
});

// ---------------------------------------------------------------------------
describe('PoliteFetcher', () => {
  function fakeNet(robots: Record<string, string | number>) {
    let clock = 0;
    const log: { url: string; at: number; ua: string | null }[] = [];
    const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      log.push({ url, at: clock, ua: new Headers(init?.headers).get('User-Agent') });
      const u = new URL(url);
      if (u.pathname === '/robots.txt') {
        const r = robots[u.host];
        if (typeof r === 'number') return new Response('x', { status: r });
        return new Response(r ?? '', { status: r == null ? 404 : 200 });
      }
      return new Response(`<html>${u.pathname}</html>`, { status: 200 });
    }) as typeof fetch;
    const fetcher = new PoliteFetcher({
      fetch: fetchImpl,
      now: () => clock,
      sleep: async (ms) => {
        clock += ms;
      },
    });
    return { fetcher, log };
  }

  it('User-Agent identificable y ≥ 1 s entre peticiones al mismo dominio', async () => {
    const { fetcher, log } = fakeNet({ 'a.test': 'User-agent: *\nDisallow:\n' });
    await fetcher.getText('https://a.test/1');
    await fetcher.getText('https://a.test/2');
    await fetcher.getText('https://a.test/3');
    assert.deepEqual(log.map((l) => l.url), ['https://a.test/robots.txt', 'https://a.test/1', 'https://a.test/2', 'https://a.test/3']);
    assert.ok(log.every((l) => l.ua === USER_AGENT && l.ua.startsWith('ImpulsoVE-bot/')));
    for (let i = 1; i < log.length; i++) assert.ok(log[i]!.at - log[i - 1]!.at >= 1000, `gap ${i}`);
  });

  it('respeta también las reglas escritas para el nombre anterior del bot', async () => {
    const { fetcher } = fakeNet({ 'c.test': 'User-agent: *\nDisallow:\n\nUser-agent: RutaVE-bot\nDisallow: /privado\n' });
    await fetcher.getText('https://c.test/ok');
    await assert.rejects(fetcher.getText('https://c.test/privado'), RobotsDisallowedError);
  });

  it('User-Agent configurable con la URL informativa del bot', async () => {
    const log: string[] = [];
    const fetcher = new PoliteFetcher({
      userAgent: botUserAgent('https://impulso.test/bot'),
      fetch: (async (_url: string, init?: RequestInit) => {
        log.push(new Headers(init?.headers).get('User-Agent') ?? '');
        return new Response('User-agent: *\nDisallow:\n', { status: 200 });
      }) as typeof fetch,
      sleep: async () => {},
    });
    await fetcher.getText('https://d.test/x');
    assert.ok(log.length > 0 && log.every((ua) => ua === 'ImpulsoVE-bot/1.0 (+https://impulso.test/bot)'));
  });

  it('robots.txt se pide una vez por origen y bloquea rutas prohibidas', async () => {
    const { fetcher, log } = fakeNet({ 'b.test': 'User-agent: *\nDisallow: /privado\n' });
    await fetcher.getText('https://b.test/ok');
    await assert.rejects(fetcher.getText('https://b.test/privado/1'), RobotsDisallowedError);
    assert.equal(log.filter((l) => l.url.endsWith('/robots.txt')).length, 1);
    assert.ok(!log.some((l) => l.url.includes('/privado')));
  });

  it('robots.txt 5xx → no se rastrea nada; 404 → se permite', async () => {
    const { fetcher } = fakeNet({ 'c.test': 503 });
    await assert.rejects(fetcher.getText('https://c.test/x'), RobotsDisallowedError);
    const { fetcher: f2 } = fakeNet({});
    assert.equal(await f2.getText('https://d.test/x'), '<html>/x</html>');
  });
});

// ---------------------------------------------------------------------------
describe('adaptador hipereventos', () => {
  it('parsea el listado Inertia (data-page)', () => {
    const { items, nextPageUrl } = parseHipereventosList(fixture('hipereventos-list.html'));
    assert.equal(nextPageUrl, null);
    assert.deepEqual(
      items.map((i) => `${i.date} ${i.time} ${i.slug}`),
      [
        '2026-11-29 07:00 vi-edicion-la-media-hipereventos-copa-movistar',
        '2026-12-13 07:00 la-guaira-homeclub-corremos-por-la-vida',
        '2026-11-29 07:00 reto-impronta-7ma-edicion',
        '2026-12-05 18:00 fitness-tour-caracas-2026',
      ],
    );
    assert.equal(items[0]!.priceUsd, 50);
    assert.equal(items[0]!.isFree, false);
  });

  it('parsea modalidades de la ficha', () => {
    assert.deepEqual(parseHipereventosEvent(fixture('hipereventos-show-la-media.html')).races, [
      { label: 'General', distance_km: 21.1, price_usd: 50, is_free: false },
    ]);
    assert.deepEqual(parseHipereventosEvent(fixture('hipereventos-show-fitness-tour.html')).races, [
      { label: 'Carrera 5K', distance_km: 5, price_usd: 25, is_free: false },
      { label: 'Caminata 5K', distance_km: 5, price_usd: 25, is_free: false },
    ]);
  });

  it('collect: normaliza, pide fichas y usa el listado si una ficha falla', async () => {
    const f = fixtureFetcher(HIPER_MAP);
    const events = await hipereventos.collect(f, { today: TODAY });
    assert.equal(events.length, 4);
    const media = events.find((e) => e.external_id === '114')!;
    assert.deepEqual(media, {
      source: 'hipereventos',
      external_id: '114',
      title: 'VI Edicion La Media Hipereventos - Copa Movistar',
      sport_guess: 'running',
      starts_at: '2026-11-29T07:00:00-04:00',
      date_local: '2026-11-29',
      time_local: '07:00',
      venue_name: 'Av. Rio de Janeiro, Las Mercedes',
      city: 'Caracas',
      state: 'Miranda',
      races: [{ label: 'General', distance_km: 21.1, price_usd: 50, is_free: false }],
      price_min_usd: 50,
      registration_url: 'https://hipereventos.com/eventos/vi-edicion-la-media-hipereventos-copa-movistar',
      source_url: 'https://hipereventos.com/eventos/vi-edicion-la-media-hipereventos-copa-movistar',
    } satisfies NormalizedEvent);

    const fitness = events.find((e) => e.source_url.endsWith('fitness-tour-caracas-2026'))!;
    assert.equal(fitness.sport_guess, 'running');
    assert.equal(fitness.starts_at, '2026-12-05T18:00:00-04:00');

    // Sin fixture de ficha → datos del listado (precio desde, sin distancia).
    const laGuaira = events.find((e) => e.source_url.endsWith('la-guaira-homeclub-corremos-por-la-vida'))!;
    assert.equal(laGuaira.races.length, 1);
    assert.equal(laGuaira.races[0]!.distance_km, null);
    assert.deepEqual([laGuaira.city, laGuaira.state], ['Caracas', 'Distrito Capital']);
  });

  it('collect: descarta eventos pasados', async () => {
    const events = await hipereventos.collect(fixtureFetcher(HIPER_MAP), { today: '2026-12-01' });
    assert.deepEqual(events.map((e) => e.date_local).sort(), ['2026-12-05', '2026-12-13']);
  });
});

// ---------------------------------------------------------------------------
describe('adaptador retosvenezuela', () => {
  const list = fixture('retos-eventos.html');

  it('parsea el calendario por pestañas de mes', () => {
    const cal = parseRetosCalendar(list);
    assert.equal(cal.length, 12);
    assert.deepEqual(cal[0], { date: '2026-08-30', title: 'Catania Automercados' });
    assert.deepEqual(cal.at(-1), { date: '2026-12-13', title: 'SANTA CORRE' });
    assert.ok(cal.some((c) => c.date === '2026-11-07' && c.title === 'Ultra Race'));
  });

  it('parsea banners con fecha/hora y enlace a la ficha', () => {
    const banners = parseRetosBanners(list);
    assert.equal(banners.length, 9);
    assert.deepEqual(banners.at(-1), { date: '2026-12-06', time: '07:00', url: 'https://www.retosvenezuela.com/10k-higuerote-run/' });
    assert.deepEqual(banners[0], { date: '2026-08-30', time: '07:00', url: 'https://www.retosvenezuela.com/catania-automercados/' });
  });

  it('une calendario + banners + menú', () => {
    const merged = mergeRetosListing(parseRetosCalendar(list), parseRetosBanners(list), parseRetosEventLinks(list));
    const santa = merged.find((m) => m.date === '2026-12-13')!;
    assert.equal(santa.url, 'https://www.retosvenezuela.com/santa-corre/');
    const higuerote = merged.find((m) => m.date === '2026-12-06')!;
    assert.deepEqual(higuerote, { date: '2026-12-06', time: '07:00', title: null, url: 'https://www.retosvenezuela.com/10k-higuerote-run/' });
    const carrizal = merged.find((m) => m.title === 'Carrizal Corre 7K')!;
    assert.equal(carrizal.url, null);
  });

  it('parsea modalidades de ambas plantillas y descarta mercancía', () => {
    assert.deepEqual(parseRetosEventPage(fixture('retos-santa-corre.html')), {
      title: 'SANTA CORRE',
      races: [
        { label: 'Santa - Caminata', distance_km: null, price_usd: 45, is_free: false },
        { label: 'Santa - Carrera', distance_km: null, price_usd: 50, is_free: false },
      ],
    });
    const higuerote = parseRetosEventPage(fixture('retos-10k-higuerote.html'));
    assert.equal(higuerote.title, '10K Higuerote RUN');
    assert.deepEqual(
      higuerote.races.map((r) => [r.label, r.distance_km, r.price_usd]),
      [
        ['Higuerote RUN 10K Estándar', 10, 35],
        ['Higuerote RUN 5K Estándar', 5, 35],
        ['Higuerote RUN 5K PLUS', 5, 45],
        ['Higuerote RUN 10K PLUS', 10, 45],
      ],
    );
  });

  it('collect: solo eventos desde hoy, con enlace oficial', async () => {
    const f = fixtureFetcher(RETOS_MAP);
    const events = await retosvenezuela.collect(f, { today: TODAY });
    assert.deepEqual(
      events.map((e) => [e.date_local, e.title, e.registration_url]),
      [
        ['2026-12-13', 'Santa Corre', 'https://www.retosvenezuela.com/santa-corre/'],
        ['2026-12-06', '10K Higuerote RUN', 'https://www.retosvenezuela.com/10k-higuerote-run/'],
      ],
    );
    const higuerote = events[1]!;
    assert.equal(higuerote.starts_at, '2026-12-06T07:00:00-04:00');
    assert.deepEqual([higuerote.city, higuerote.state], ['Higuerote', 'Miranda']);
    assert.equal(higuerote.price_min_usd, 35);
    assert.equal(higuerote.sport_guess, 'running');
    // Sin hora en el calendario → medianoche y time_local null (el revisor la completa).
    assert.equal(events[0]!.time_local, null);
    // Nunca se piden rutas de carrito/inscripción.
    assert.ok(!f.calls.some((u) => /carrito|add-to-cart|wc-ajax|mi-cuenta/.test(u)));
  });
});

// ---------------------------------------------------------------------------
describe('runIngest', () => {
  function memoryDb(sources: IngestSourceRow[]) {
    const rows = new Map<string, { hash: string; payload: unknown; status: string }>();
    const runs: Record<string, string> = {};
    const db: IngestDb = {
      async listEnabledSources() {
        return sources;
      },
      async upsertCandidate(_slug, url, hash, payload): Promise<UpsertResult> {
        const existing = rows.get(url);
        if (!existing) {
          const dup = [...rows.values()].some((r) => r.hash === hash);
          rows.set(url, { hash, payload, status: dup ? 'duplicate' : 'pending' });
          return dup ? 'duplicate' : 'inserted';
        }
        if (existing.hash === hash) return 'unchanged';
        rows.set(url, { hash, payload, status: 'pending' });
        return 'updated';
      },
      async finishRun(slug, status) {
        runs[slug] = status;
      },
    };
    return { db, rows, runs };
  }

  it('encola en pending, es idempotente y aísla fallos por fuente', async () => {
    const { db, rows, runs } = memoryDb([
      { slug: 'hipereventos', adapter: 'hipereventos' },
      { slug: 'retosvenezuela', adapter: 'retosvenezuela' },
      { slug: 'fantasma', adapter: 'no-existe' },
    ]);
    const fetcher = fixtureFetcher({ ...HIPER_MAP, ...RETOS_MAP });

    const first = await runIngest({ db, fetcher, adapters: ADAPTERS, today: TODAY });
    assert.deepEqual(
      first.map((r) => [r.source, r.ok, r.counts.inserted]),
      [
        ['hipereventos', true, 4],
        ['retosvenezuela', true, 2],
        ['fantasma', false, 0],
      ],
    );
    assert.equal(rows.size, 6);
    assert.ok([...rows.values()].every((r) => r.status === 'pending'));
    assert.match(runs.hipereventos!, /^ok: 4 vistos · 4 nuevos/);
    assert.match(runs.fantasma!, /^error: adaptador desconocido/);

    const second = await runIngest({ db, fetcher, adapters: ADAPTERS, today: TODAY, only: ['hipereventos'] });
    assert.deepEqual(second.map((r) => [r.source, r.counts.unchanged, r.counts.inserted]), [['hipereventos', 4, 0]]);
  });

  it('un error de red en una fuente se reporta sin romper la corrida', async () => {
    const { db, runs } = memoryDb([{ slug: 'hipereventos', adapter: 'hipereventos' }]);
    const reports = await runIngest({ db, fetcher: fixtureFetcher({}), adapters: ADAPTERS, today: TODAY });
    assert.equal(reports[0]!.ok, false);
    assert.match(runs.hipereventos!, /^error: HTTP 404/);
  });
});

describe('aviso por correo', () => {
  const cand = (n: number, extra: Partial<PendingCandidate> = {}): PendingCandidate => ({
    id: `id-${n}`,
    review_token: `00000000-0000-4000-8000-00000000000${n}`,
    matched_edition_id: null,
    payload: { title: `Evento <${n}>`, starts_at: '2026-12-06T06:00:00-04:00', city: 'Caracas', price_min_usd: 25 },
    source: { name: 'Hipereventos' },
    ...extra,
  });
  const ok = (source: string): SourceReport => ({ source, ok: true, found: 1, counts: { inserted: 1, duplicate: 0, unchanged: 0, updated: 0 } });
  const bad = (source: string): SourceReport => ({ source, ok: false, found: 0, counts: { inserted: 0, duplicate: 0, unchanged: 0, updated: 0 }, error: 'HTTP 500' });
  const BASE = 'https://impulsove.example/';

  it('sin candidatos ni errores no hay correo', () => {
    assert.equal(buildReviewEmail({ candidates: [], baseUrl: BASE, reports: [ok('hipereventos')] }), null);
  });

  it('un enlace de revisión por evento, con el HTML escapado', () => {
    const mail = buildReviewEmail({ candidates: [cand(1), cand(2, { matched_edition_id: 'ed-1' })], baseUrl: BASE, reports: [ok('a')] })!;
    assert.equal(mail.subject, 'Impulso VE · 2 eventos por revisar');
    assert.match(mail.text, /https:\/\/impulsove\.example\/admin\/revision\/00000000-0000-4000-8000-000000000001/);
    assert.match(mail.text, /Actualiza un evento que ya está publicado/);
    assert.match(mail.text, /dom|sáb|lun|mar|mié|jue|vie/i);
    assert.ok(mail.html.includes('Evento &lt;1&gt;'));
    assert.ok(!mail.html.includes('Evento <1>'));
    assert.ok(mail.html.includes('Revisar y decidir'));
  });

  it('avisa de fuentes con error aunque no haya eventos', () => {
    const mail = buildReviewEmail({ candidates: [], baseUrl: BASE, reports: [bad('retosvenezuela')] })!;
    assert.equal(mail.subject, 'Impulso VE · 1 fuente con error');
    assert.match(mail.text, /retosvenezuela: HTTP 500/);
  });

  it('limita el correo y deja el resto para el siguiente aviso', () => {
    const many = Array.from({ length: MAX_PER_EMAIL + 3 }, (_, i) => cand(i % 9, { id: `x-${i}`, review_token: `t-${i}` }));
    const mail = buildReviewEmail({ candidates: many, baseUrl: BASE, reports: [] })!;
    assert.match(mail.text, /y 3 más/);
    assert.equal((mail.text.match(/Revisar: /g) ?? []).length, MAX_PER_EMAIL);
  });

  it('la configuración exige clave, remitente, destinatarios y URL base', () => {
    const env = { RESEND_API_KEY: 'k', RESEND_FROM: 'Impulso <a@b.c>', REVIEW_EMAIL_TO: 'x@y.z, w@y.z ', REVIEW_BASE_URL: BASE };
    assert.deepEqual(mailConfigFromEnv((k) => env[k as keyof typeof env])?.to, ['x@y.z', 'w@y.z']);
    assert.equal(mailConfigFromEnv((k) => (k === 'REVIEW_BASE_URL' ? undefined : env[k as keyof typeof env])), null);
  });

  function notifyDb(list: PendingCandidate[]) {
    const marked: string[] = [];
    return {
      marked,
      db: {
        listToNotify: async () => list,
        markNotified: async (ids: string[]) => void marked.push(...ids),
      },
    };
  }
  const config = { resendKey: 'k', from: 'a@b.c', to: ['x@y.z'], baseUrl: BASE };

  it('marca como avisados solo si el correo salió', async () => {
    const { db, marked } = notifyDb([cand(1), cand(2)]);
    const sent: unknown[] = [];
    const fetchImpl = (async (_url: string, init: RequestInit) => {
      sent.push(JSON.parse(String(init.body)));
      return new Response('{}', { status: 200 });
    }) as unknown as typeof fetch;
    const r = await notifyReviewers({ db, config, reports: [ok('a')], fetchImpl });
    assert.deepEqual([r.sent, r.candidates], [true, 2]);
    assert.deepEqual(marked, ['id-1', 'id-2']);
    assert.equal((sent[0] as { to: string[] }).to[0], 'x@y.z');
  });

  it('si Resend falla no marca nada y no lanza', async () => {
    const { db, marked } = notifyDb([cand(1)]);
    const fetchImpl = (async () => new Response('boom', { status: 500 })) as unknown as typeof fetch;
    const r = await notifyReviewers({ db, config, reports: [ok('a')], fetchImpl });
    assert.equal(r.sent, false);
    assert.match(r.error ?? '', /Resend 500/);
    assert.deepEqual(marked, []);
  });

  it('sin configuración de correo no hace nada', async () => {
    const { db } = notifyDb([cand(1)]);
    const r = await notifyReviewers({ db, config: null, reports: [] });
    assert.deepEqual([r.sent, r.error], [false, 'correo no configurado']);
  });
});

describe('etiqueta de modalidad con distancia', () => {
  it('agrega la distancia cuando el nombre no la trae', () => {
    assert.equal(withDistance('Caminata', 5), 'Caminata 5K');
    assert.equal(withDistance('Maratón', 21.1), 'Maratón 21,1K');
    assert.equal(withDistance('Travesía', 0.75), 'Travesía 750 m');
  });
  it('no duplica si ya la trae o no hay distancia', () => {
    assert.equal(withDistance('Carrera 10K', 10), 'Carrera 10K');
    assert.equal(withDistance('Caminata 5K - Menores 15 años', 5), 'Caminata 5K - Menores 15 años');
    assert.equal(withDistance('General', null), 'General');
  });
});

describe('clasificación de deporte', () => {
  it('"Fitness Tour" con carrera y caminata es running, no hyrox', () => {
    assert.equal(guessSport('Carrera', 'Caminata', 'Fitness Tour Caracas 2026'), 'running');
  });
  it('lo específico gana a "carrera" y a las distancias', () => {
    assert.equal(guessSport('Carrera', 'Hyrox Venezuela Open'), 'hyrox');
    assert.equal(guessSport('21K', 'Trail del Ávila'), 'trail');
    assert.equal(guessSport('Triatlón Sprint', '5K'), 'triatlon');
  });
  it('sin pistas claras NO asume running: va a otros', () => {
    assert.equal(guessSport('Concierto', null), 'otros');
    assert.equal(guessSport(), 'otros');
  });
});

describe('adaptador feveda', () => {
  it('lee solo las competencias futuras del JSON-LD', () => {
    const events = parseFeveda(fixture('feveda-resultados.html'), '2026-12-02');
    assert.equal(events.length, 1);
    const [e] = events;
    assert.match(e!.title, /Pasión Acuática 2026/);
    assert.equal(e!.sport_guess, 'natacion');
    assert.equal(e!.starts_at, '2026-12-08T00:00:00-04:00');
    assert.deepEqual([e!.city, e!.state], ['Puerto Ordaz', 'Bolívar']);
    assert.ok(e!.source_url.startsWith('https://feveda.org/'));
  });
  it('cada competencia tiene su propia URL', () => {
    const events = parseFeveda(fixture('feveda-resultados.html'), '2026-01-01');
    assert.ok(events.length >= 5);
    assert.equal(new Set(events.map((e) => e.source_url)).size, events.length);
  });
  it('collect pide una sola página; sin datos no inventa eventos', async () => {
    const f = fixtureFetcher({ 'https://feveda.org/resultados/': 'feveda-resultados.html' });
    await feveda.collect(f, { today: TODAY });
    assert.equal(f.calls.length, 1);
    assert.deepEqual(parseFeveda('<html></html>', TODAY), []);
  });
});
