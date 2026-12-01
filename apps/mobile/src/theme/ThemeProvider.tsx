import AsyncStorage from '@react-native-async-storage/async-storage';
import { motion, radii, spacing, themes, typography, type ThemeColors, type ThemeName } from '@impulsove/shared';
import * as SystemUI from 'expo-system-ui';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

export type ThemePreference = ThemeName | 'system';

const STORAGE_KEY = 'impulsove:theme';

export interface Theme {
  name: ThemeName;
  colors: ThemeColors;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: typeof typography;
  motion: typeof motion;
  isDark: boolean;
}

interface ThemeContextValue {
  theme: Theme;
  preference: ThemePreference;
  setPreference: (pref: ThemePreference) => void;
}

function buildTheme(name: ThemeName): Theme {
  return { name, colors: themes[name], spacing, radii, typography, motion, isDark: name === 'dark' };
}

const DARK = buildTheme('dark');
const LIGHT = buildTheme('light');

const ThemeContext = createContext<ThemeContextValue>({
  theme: DARK,
  preference: 'dark',
  setPreference: () => undefined,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Modo oscuro deportivo por defecto: no seguimos al sistema salvo que el usuario lo elija.
  const [preference, setPref] = useState<ThemePreference>('dark');
  const system = useColorScheme();

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => {
        if (v === 'dark' || v === 'light' || v === 'system') setPref(v);
      })
      .catch(() => undefined);
  }, []);

  const setPreference = useCallback((pref: ThemePreference) => {
    setPref(pref);
    AsyncStorage.setItem(STORAGE_KEY, pref).catch(() => undefined);
  }, []);

  const resolved: ThemeName = preference === 'system' ? (system === 'light' ? 'light' : 'dark') : preference;
  const theme = resolved === 'dark' ? DARK : LIGHT;

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => undefined);
  }, [theme]);

  const value = useMemo(() => ({ theme, preference, setPreference }), [theme, preference, setPreference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext).theme;
}

export function useThemePreference() {
  const { preference, setPreference } = useContext(ThemeContext);
  return { preference, setPreference };
}

/**
 * Estilos dependientes del tema, memoizados por tema:
 *   const styles = useStyles(createStyles);
 *   const createStyles = (t: Theme) => StyleSheet.create({...})
 */
export function useStyles<T extends object>(factory: (theme: Theme) => T): T {
  const theme = useTheme();
  return useMemo(() => factory(theme), [factory, theme]);
}
