import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider } from '@/components/feedback/Toast';
import { STORAGE_KEYS } from '@/lib/storage';
import { FavoritesProvider, useFavorites } from '@/state/favorites';
import { FiltersProvider } from '@/state/filters';
import { PreferencesProvider, usePreferences } from '@/state/preferences';
import { fontAssets, ThemeProvider, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const ONE_DAY = 24 * 60 * 60_000;

/** Caché offline-first: el feed, fichas y run clubs se ven sin conexión (datos móviles VE). */
const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: STORAGE_KEYS.queryCache, throttleTime: 2000 });

function AppStack() {
  const theme = useTheme();
  const { prefs, ready: prefsReady } = usePreferences();
  const { ready: favReady } = useFavorites();
  const ready = prefsReady && favReady;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
          animation: 'fade_from_bottom',
        }}
      >
        <Stack.Protected guard={prefs.onboarded}>
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="evento/[slug]" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen
            name="reportar"
            options={{
              presentation: 'formSheet',
              sheetAllowedDetents: [0.75, 1],
              sheetGrabberVisible: true,
              sheetCornerRadius: 24,
              contentStyle: { backgroundColor: theme.colors.surface },
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!prefs.onboarded}>
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="design-system" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 5 * 60_000, gcTime: 7 * ONE_DAY, retry: 2, refetchOnWindowFocus: false, networkMode: 'offlineFirst' },
        },
      }),
  );

  // Si las fuentes fallan seguimos con las del sistema: nunca bloquear la app.
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <PersistQueryClientProvider
            client={queryClient}
            persistOptions={{ persister, maxAge: 7 * ONE_DAY, buster: 'v2' }}
          >
            <PreferencesProvider>
              <FavoritesProvider>
                <FiltersProvider>
                  <BottomSheetModalProvider>
                    <ToastProvider>
                      <AppStack />
                    </ToastProvider>
                  </BottomSheetModalProvider>
                </FiltersProvider>
              </FavoritesProvider>
            </PreferencesProvider>
          </PersistQueryClientProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
