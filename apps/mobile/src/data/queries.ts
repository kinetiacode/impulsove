import { EMPTY_FILTERS, toRpcArgs, type EditionCardRow, type EventFilters } from '@impulsove/shared';
import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { data } from './dataSource';
import type { FilterArgs } from './source';

export const PAGE_SIZE = 20;

export const queryKeys = {
  feed: (args: FilterArgs) => ['feed', args] as const,
  count: (args: FilterArgs) => ['count', args] as const,
  featured: (args: FilterArgs) => ['featured', args] as const,
  map: (args: FilterArgs) => ['map', args] as const,
  edition: (slug: string) => ['edition', slug] as const,
  editionsByIds: (ids: string[]) => ['editions-by-ids', [...ids].sort()] as const,
  runClubs: () => ['run-clubs'] as const,
};

/** Args de RPC estables mientras no cambien los filtros (las fechas se recalculan por día). */
export function useFilterArgs(filters: EventFilters): FilterArgs {
  const day = new Date().toISOString().slice(0, 10);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `day` invalida a medianoche
  return useMemo(() => toRpcArgs(filters), [filters, day]);
}

/** Feed cronológico paginado de 20 en 20 (próximos primero, pasados ocultos). */
export function useFeed(args: FilterArgs) {
  return useInfiniteQuery({
    queryKey: queryKeys.feed(args),
    initialPageParam: 0,
    queryFn: ({ pageParam }) => data.searchEditions(args, PAGE_SIZE, pageParam),
    getNextPageParam: (last, pages) => (last.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined),
    placeholderData: keepPreviousData,
  });
}

/** Estados que tienen eventos próximos, con cuántos (de más a menos). */
export function useStateCounts() {
  return useQuery({
    queryKey: ['state-counts'],
    queryFn: async () => {
      const rows = await data.searchEditions(toRpcArgs(EMPTY_FILTERS), 100, 0);
      const counts = new Map<string, number>();
      for (const e of rows) if (e.state) counts.set(e.state, (counts.get(e.state) ?? 0) + 1);
      return [...counts].map(([state, count]) => ({ state, count })).sort((a, b) => b.count - a.count || a.state.localeCompare(b.state));
    },
    staleTime: 5 * 60_000,
  });
}

/** Conteo real para el CTA "Ver N eventos" del bottom sheet. */
export function useEditionCount(args: FilterArgs, enabled = true) {
  return useQuery({
    queryKey: queryKeys.count(args),
    queryFn: () => data.countEditions(args),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export function useFeatured(args: FilterArgs) {
  const featuredArgs = useMemo(() => ({ ...args, p_featured_only: true }), [args]);
  return useQuery({
    queryKey: queryKeys.featured(featuredArgs),
    queryFn: () => data.searchEditions(featuredArgs, 5, 0),
  });
}

/** Ediciones con coordenadas para el mapa (tope de 100: el clustering resuelve la densidad). */
export function useMapEditions(args: FilterArgs) {
  return useQuery({
    queryKey: queryKeys.map(args),
    queryFn: async () => (await data.searchEditions(args, 100, 0)).filter((e) => e.lat != null && e.lng != null),
    placeholderData: keepPreviousData,
  });
}

/**
 * Ficha por slug. Usa como placeholder la tarjeta que ya esté en caché (feed, mapa o favoritos)
 * para que la ficha abra instantánea, incluso offline.
 */
export function useEdition(slug: string, fallback?: EditionCardRow | null) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: queryKeys.edition(slug),
    queryFn: async () => {
      const row = await data.getEditionBySlug(slug);
      if (!row) throw new Error('not-found');
      return row;
    },
    placeholderData: () => fallback ?? findCachedEdition(qc, (e) => e.slug === slug),
    retry: (count, err) => err.message !== 'not-found' && count < 2,
  });
}

export function useEditionsByIds(ids: string[]) {
  return useQuery({
    queryKey: queryKeys.editionsByIds(ids),
    queryFn: () => data.getEditionsByIds(ids),
    enabled: ids.length > 0,
  });
}

export function useRunClubs() {
  return useQuery({ queryKey: queryKeys.runClubs(), queryFn: () => data.getRunClubs(), staleTime: 30 * 60_000 });
}

type QC = ReturnType<typeof useQueryClient>;

export function findCachedEdition(qc: QC, predicate: (e: EditionCardRow) => boolean): EditionCardRow | undefined {
  for (const [, value] of qc.getQueriesData<unknown>({})) {
    const rows: unknown[] = Array.isArray(value)
      ? value
      : value && typeof value === 'object' && 'pages' in value
        ? (value as { pages: unknown[][] }).pages.flat()
        : value && typeof value === 'object' && 'slug' in value
          ? [value]
          : [];
    for (const r of rows) {
      if (r && typeof r === 'object' && 'slug' in r && 'starts_at' in r && predicate(r as EditionCardRow)) return r as EditionCardRow;
    }
  }
  return undefined;
}
