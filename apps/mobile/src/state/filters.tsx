import { EMPTY_FILTERS, type EventFilters } from '@impulsove/shared';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { usePreferences } from './preferences';

interface FiltersContextValue {
  /** Filtros efectivos: los del usuario + los estados de preferencias. */
  filters: EventFilters;
  /** Filtros editables (sin el lugar, que vive en preferencias). */
  draft: EventFilters;
  set: (patch: Partial<EventFilters>) => void;
  replace: (next: EventFilters) => void;
  reset: () => void;
}

const FiltersContext = createContext<FiltersContextValue | null>(null);

/** Filtros compartidos entre Explorar, el bottom sheet y el Mapa. */
export function FiltersProvider({ children }: { children: ReactNode }) {
  const { prefs } = usePreferences();
  const [draft, setDraft] = useState<EventFilters>(EMPTY_FILTERS);

  const set = useCallback((patch: Partial<EventFilters>) => setDraft((prev) => ({ ...prev, ...patch })), []);
  const replace = useCallback((next: EventFilters) => setDraft(next), []);
  const reset = useCallback(() => setDraft((prev) => ({ ...EMPTY_FILTERS, query: prev.query })), []);

  const filters = useMemo<EventFilters>(() => ({ ...draft, states: prefs.states }), [draft, prefs.states]);
  const value = useMemo(() => ({ filters, draft, set, replace, reset }), [filters, draft, set, replace, reset]);
  return <FiltersContext.Provider value={value}>{children}</FiltersContext.Provider>;
}

export function useFilters(): FiltersContextValue {
  const ctx = useContext(FiltersContext);
  if (!ctx) throw new Error('useFilters fuera de FiltersProvider');
  return ctx;
}
