import { getCity, type SportSlug } from '@impulsove/shared';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { readJson, STORAGE_KEYS, writeJson } from '@/lib/storage';

/** Preferencias locales (sin cuenta). `states` vacío = todo el país. */
export interface Preferences {
  onboarded: boolean;
  states: string[];
  sports: SportSlug[];
  pushEnabled: boolean;
}

const DEFAULTS: Preferences = { onboarded: false, states: [], sports: [], pushEnabled: false };

/** Versiones anteriores guardaban una sola `city`: se convierte en sus estados. */
type Stored = Partial<Preferences> & { city?: string };

function migrate({ city, ...stored }: Stored): Preferences {
  const states = stored.states ?? (city ? [...(getCity(city)?.states ?? [])] : []);
  return { ...DEFAULTS, ...stored, states };
}

export function placeLabelFor(states: readonly string[]): string {
  if (states.length === 0) return 'Todo el país';
  return states.length === 1 ? states[0]! : `${states.length} estados`;
}

interface PreferencesContextValue {
  prefs: Preferences;
  ready: boolean;
  update: (patch: Partial<Preferences>) => void;
  /** "Todo el país", el nombre del estado o "N estados". */
  placeLabel: string;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(DEFAULTS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    readJson<Stored>(STORAGE_KEYS.preferences, {}).then((stored) => {
      setPrefs(migrate(stored));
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

  const value = useMemo<PreferencesContextValue>(
    () => ({ prefs, ready, update, placeLabel: placeLabelFor(prefs.states) }),
    [prefs, ready, update],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences fuera de PreferencesProvider');
  return ctx;
}
