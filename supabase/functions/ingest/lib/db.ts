/**
 * Acceso mínimo a la base vía PostgREST con la clave de servicio (sin dependencias).
 * Las tablas de ingesta no son accesibles para anon/authenticated (RLS + sin grants).
 */
import type { NotifyDb, PendingCandidate } from './notify.ts';

export interface IngestSourceRow {
  slug: string;
  adapter: string;
}

export type UpsertResult = 'inserted' | 'duplicate' | 'unchanged' | 'updated';

export interface IngestDb {
  listEnabledSources(): Promise<IngestSourceRow[]>;
  upsertCandidate(sourceSlug: string, sourceUrl: string, contentHash: string, payload: unknown): Promise<UpsertResult>;
  finishRun(sourceSlug: string, status: string): Promise<void>;
}

export function createRestDb(supabaseUrl: string, serviceKey: string, fetchImpl: typeof fetch = fetch): IngestDb & NotifyDb {
  const base = `${supabaseUrl.replace(/\/$/, '')}/rest/v1`;
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };

  async function call(path: string, init: RequestInit): Promise<unknown> {
    const res = await fetchImpl(`${base}${path}`, { ...init, headers: { ...headers, ...(init.headers ?? {}) } });
    const text = await res.text();
    if (!res.ok) throw new Error(`PostgREST ${res.status} ${path}: ${text.slice(0, 300)}`);
    return text ? JSON.parse(text) : null;
  }

  return {
    async listEnabledSources() {
      return (await call('/ingest_sources?select=slug,adapter&enabled=eq.true&order=slug', { method: 'GET' })) as IngestSourceRow[];
    },
    async upsertCandidate(sourceSlug, sourceUrl, contentHash, payload) {
      return (await call('/rpc/ingest_upsert_candidate', {
        method: 'POST',
        body: JSON.stringify({
          p_source_slug: sourceSlug,
          p_source_url: sourceUrl,
          p_content_hash: contentHash,
          p_payload: payload,
        }),
      })) as UpsertResult;
    },
    async finishRun(sourceSlug, status) {
      await call(`/ingest_sources?slug=eq.${encodeURIComponent(sourceSlug)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ last_run_at: new Date().toISOString(), last_status: status.slice(0, 500) }),
      });
    },
    /** Candidatos pendientes que aún no salieron en ningún correo (los más antiguos primero). */
    async listToNotify(limit) {
      const select = 'id,review_token,matched_edition_id,payload,source:ingest_sources(name)';
      const path = `/ingest_candidates?select=${select}&status=eq.pending&notified_at=is.null&order=first_seen_at.asc&limit=${limit}`;
      return (await call(path, { method: 'GET' })) as PendingCandidate[];
    },
    async markNotified(ids) {
      if (!ids.length) return;
      await call(`/ingest_candidates?id=in.(${ids.join(',')})`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ notified_at: new Date().toISOString() }),
      });
    },
  };
}
