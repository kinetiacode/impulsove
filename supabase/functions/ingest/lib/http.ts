import { ALLOW_ALL, DISALLOW_ALL, parseRobots, type RobotsPolicy } from './robots.ts';
import type { Fetcher } from './types.ts';

export const BOT_TOKEN = 'ImpulsoVE-bot';
/** Nombre anterior del bot: si algún sitio le dejó reglas en su robots.txt, también se respetan. */
export const LEGACY_BOT_TOKEN = 'RutaVE-bot';
/** Página pública que explica qué recoge el bot y cómo pedir que no visite un sitio. */
export const DEFAULT_BOT_INFO_URL = 'https://kinetiacode.com';

/** User-Agent identificable con enlace a la página informativa del bot (`<web>/bot`). */
export function botUserAgent(infoUrl: string = DEFAULT_BOT_INFO_URL): string {
  return `${BOT_TOKEN}/1.0 (+${infoUrl})`;
}

export const USER_AGENT = botUserAgent();

export class RobotsDisallowedError extends Error {
  constructor(url: string) {
    super(`robots.txt no permite ${url}`);
    this.name = 'RobotsDisallowedError';
  }
}

export interface PoliteFetcherOptions {
  fetch?: typeof fetch;
  /** User-Agent a enviar (por defecto `USER_AGENT`). */
  userAgent?: string;
  /** Intervalo mínimo entre peticiones al mismo host (por defecto 1000 ms → 1 req/s). */
  minIntervalMs?: number;
  timeoutMs?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

/**
 * Cliente HTTP "educado": User-Agent identificable, respeta robots.txt (cacheado por origen),
 * máximo 1 petición/segundo por host (incluida la de robots.txt) y timeout por petición.
 */
export class PoliteFetcher implements Fetcher {
  private readonly fetchImpl: typeof fetch;
  private readonly userAgent: string;
  private readonly minIntervalMs: number;
  private readonly timeoutMs: number;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly robots = new Map<string, Promise<RobotsPolicy>>();
  private readonly nextSlot = new Map<string, number>();
  /** Número de peticiones reales realizadas (útil en tests y logs). */
  requests = 0;

  constructor(opts: PoliteFetcherOptions = {}) {
    this.fetchImpl = opts.fetch ?? fetch;
    this.userAgent = opts.userAgent ?? USER_AGENT;
    this.minIntervalMs = opts.minIntervalMs ?? 1000;
    this.timeoutMs = opts.timeoutMs ?? 20_000;
    this.now = opts.now ?? (() => Date.now());
    this.sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  }

  async getText(url: string): Promise<string> {
    const u = new URL(url);
    const policy = await this.policyFor(u);
    if (!policy.isAllowed(u.pathname + u.search)) throw new RobotsDisallowedError(url);
    const res = await this.request(u);
    if (!res.ok) {
      await res.body?.cancel();
      throw new Error(`HTTP ${res.status} en ${url}`);
    }
    return await res.text();
  }

  private policyFor(u: URL): Promise<RobotsPolicy> {
    let p = this.robots.get(u.origin);
    if (!p) {
      p = this.loadRobots(u);
      this.robots.set(u.origin, p);
    }
    return p;
  }

  private async loadRobots(u: URL): Promise<RobotsPolicy> {
    try {
      const res = await this.request(new URL('/robots.txt', u.origin));
      if (res.ok) {
        // Se exige permiso tanto para el nombre actual como para el anterior del bot.
        const text = await res.text();
        const current = parseRobots(text, BOT_TOKEN);
        const legacy = parseRobots(text, LEGACY_BOT_TOKEN);
        return { isAllowed: (path) => current.isAllowed(path) && legacy.isAllowed(path) };
      }
      await res.body?.cancel();
      // RFC 9309: 4xx → sin restricciones; 5xx → asumir todo prohibido.
      return res.status >= 400 && res.status < 500 ? ALLOW_ALL : DISALLOW_ALL;
    } catch {
      return DISALLOW_ALL;
    }
  }

  private async request(u: URL): Promise<Response> {
    await this.waitTurn(u.host);
    this.requests++;
    return await this.fetchImpl(u.toString(), {
      headers: { 'User-Agent': this.userAgent, Accept: 'text/html,text/plain;q=0.9,*/*;q=0.5', 'Accept-Language': 'es-VE,es;q=0.9' },
      redirect: 'follow',
      signal: AbortSignal.timeout(this.timeoutMs),
    });
  }

  /** Reserva el siguiente hueco libre del host; seguro ante llamadas concurrentes. */
  private async waitTurn(host: string): Promise<void> {
    const now = this.now();
    const slot = Math.max(now, this.nextSlot.get(host) ?? 0);
    this.nextSlot.set(host, slot + this.minIntervalMs);
    if (slot > now) await this.sleep(slot - now);
  }
}
