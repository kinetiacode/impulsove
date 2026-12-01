import { getCity, type SportSlug } from '@impulsove/shared';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { readJson, STORAGE_KEYS, writeJson } from '@/lib/storage';

/** Preferencias locales (sin cuenta). `city` = slug de FEATURED_CITIES o 'all' (todo el país). */
export interface Preferences {
  onboarded: boolean;
  city: string;
  sports: SportSlug[];
  pushEnabled: boolean;
}

const DEFAULTS: Preferences = { onboarded: false, city: 'all', sports: [], pushEnabled: false };

interface PreferencesContextValue {
  prefs: Preferences;
  ready: boolean;
  update: (patch: Partial<Preferences>) => void;
  /** Ciudades para filtros/push: [] cuando es todo el país. */
  cities: string[];
  cityLabel: string;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(DEFAULTS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    readJson<Partial<Preferences>>(STORAGE_KEYS.preferences, {}).then((stored) => {
      setPrefs({ ...DEFAULTS, ...stored });
      setReady(true);
    });
  }, []);

  const update = useCallback((patch: Partial<Preferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      writeJson(STORAGE_KEYS.preferences, next);
      return next;
    });
  }, []);

  const value = useMemo<PreferencesContextValue>(() => {
    const city = getCity(prefs.city);
    return {
      prefs,
      ready,
      update,
      cities: city ? [city.slug] : [],
      cityLabel: city?.name ?? 'Todo el país',
    };
  }, [prefs, ready, update]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences fuera de PreferencesProvider');
  return ctx;
}
