import type { Adapter } from '../lib/types.ts';
import { feveda } from './feveda.ts';
import { hipereventos } from './hipereventos.ts';
import { retosvenezuela } from './retosvenezuela.ts';

/**
 * Solo fuentes marcadas "apta" en design/fuentes-ingesta.md.
 * La clave coincide con `ingest_sources.adapter`.
 */
export const ADAPTERS: Record<string, Adapter> = {
  hipereventos,
  retosvenezuela,
  feveda,
};
