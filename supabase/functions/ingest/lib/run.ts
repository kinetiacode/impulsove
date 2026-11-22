import type { IngestDb, UpsertResult } from './db.ts';
import { contentHash } from './normalize.ts';
import type { Adapter, Fetcher } from './types.ts';

export interface SourceReport {
  source: string;
  ok: boolean;
  found: number;
  counts: Record<UpsertResult, number>;
  error?: string;
}

export interface RunOptions {
  db: IngestDb;
  fetcher: Fetcher;
  adapters: Record<string, Adapter>;
  today: string;
  /** Limitar a ciertas fuentes (slug). */
  only?: string[];
}

/**
 * Recorre las fuentes habilitadas en secuencia (cada adaptador ya limita 1 req/s por dominio),
 * normaliza, hashea y encola en `ingest_candidates`. Un fallo en una fuente no detiene las demás.
 * Nunca publica: solo escribe en la cola de revisión.
 */
export async function runIngest(opts: RunOptions): Promise<SourceReport[]> {
  const sources = await opts.db.listEnabledSources();
  const reports: SourceReport[] = [];

  for (const source of sources) {
    if (opts.only?.length && !opts.only.includes(source.slug)) continue;
    const counts: Record<UpsertResult, number> = { inserted: 0, duplicate: 0, unchanged: 0, updated: 0 };
    const adapter = opts.adapters[source.adapter];
    if (!adapter) {
      const error = `adaptador desconocido: ${source.adapter}`;
      await opts.db.finishRun(source.slug, `error: ${error}`);
      reports.push({ source: source.slug, ok: false, found: 0, counts, error });
      continue;
    }
    try {
      const events = await adapter.collect(opts.fetcher, { today: opts.today });
      for (const event of events) {
        const payload = { ...event, source: source.slug };
        const result = await opts.db.upsertCandidate(source.slug, payload.source_url, await contentHash(payload), payload);
        counts[result]++;
      }
      const status = `ok: ${events.length} vistos · ${counts.inserted} nuevos · ${counts.updated} cambiados · ${counts.duplicate} duplicados`;
      await opts.db.finishRun(source.slug, status);
      reports.push({ source: source.slug, ok: true, found: events.length, counts });
    } catch (err) {
      const error = (err as Error).message ?? String(err);
      await opts.db.finishRun(source.slug, `error: ${error}`);
      reports.push({ source: source.slug, ok: false, found: 0, counts, error });
    }
  }
  return reports;
}
