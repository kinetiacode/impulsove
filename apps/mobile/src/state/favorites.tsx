import type { EditionCardRow } from '@impulsove/shared';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { haptics } from '@/lib/haptics';
import { readJson, STORAGE_KEYS, writeJson } from '@/lib/storage';

/**
 * "Mis Eventos" 100 % local (sin login). Guardamos los IDs y una copia de la tarjeta
 * para mostrar la lista y la cuenta regresiva aunque no haya conexión.
 */
interface StoredFavorites {
  ids: string[];
  snapshots: Record<string, EditionCardRow>;
}

interface FavoritesContextValue {
  ids: string[];
  snapshots: Record<string, EditionCardRow>;
  ready: boolean;
  isSaved: (id: string) => boolean;
  /** Devuelve el nuevo estado (true = guardado). */
  toggle: (edition: EditionCardRow) => boolean;
  /** Refresca las copias locales con datos frescos del servidor. */
  refreshSnapshots: (rows: EditionCardRow[]) => void;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);
const EMPTY: StoredFavorites = { ids: [], snapshots: {} };

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredFavorites>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    readJson<StoredFavorites>(STORAGE_KEYS.favorites, EMPTY).then((s) => {
      setState({ ids: s.ids ?? [], snapshots: s.snapshots ?? {} });
      setReady(true);
    });
  }, []);

  const persist = useCallback((next: StoredFavorites) => {
    writeJson(STORAGE_KEYS.favorites, next);
    return next;
  }, []);

  const isSaved = useCallback((id: string) => state.ids.includes(id), [state.ids]);

  const toggle = useCallback(
    (edition: EditionCardRow) => {
      const saving = !state.ids.includes(edition.id);
      haptics[saving ? 'success' : 'light']();
      setState((prev) => {
        if (prev.ids.includes(edition.id)) {
          const { [edition.id]: _removed, ...rest } = prev.snapshots;
          return persist({ ids: prev.ids.filter((x) => x !== edition.id), snapshots: rest });
        }
        return persist({ ids: [...prev.ids, edition.id], snapshots: { ...prev.snapshots, [edition.id]: edition } });
      });
      return saving;
    },
    [state.ids, persist],
  );

  const refreshSnapshots = useCallback(
    (rows: EditionCardRow[]) => {
      if (rows.length === 0) return;
      setState((prev) => {
        const snapshots = { ...prev.snapshots };
        let changed = false;
        for (const r of rows) {
          if (prev.ids.includes(r.id) && JSON.stringify(snapshots[r.id]) !== JSON.stringify(r)) {
            snapshots[r.id] = r;
            changed = true;
          }
        }
        return changed ? persist({ ...prev, snapshots }) : prev;
      });
    },
    [persist],
  );

  const value = useMemo(
    () => ({ ids: state.ids, snapshots: state.snapshots, ready, isSaved, toggle, refreshSnapshots }),
    [state, ready, isSaved, toggle, refreshSnapshots],
  );
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites fuera de FavoritesProvider');
  return ctx;
}
