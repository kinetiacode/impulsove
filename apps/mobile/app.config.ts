import type { ExpoConfig, ConfigContext } from 'expo/config';

/**
 * Config dinámica: app.json no lee variables de entorno, y la API key de Google Maps
 * no debe quedar escrita en el repo.
 */
const BACKGROUND = '#0D0F12';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Impulso VE',
  slug: 'impulsove',
  owner: process.env.EXPO_OWNER || undefined,
  scheme: 'impulsove',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  // El tema real lo decide la app (oscuro por defecto, seleccionable en Ajustes).
  userInterfaceStyle: 'automatic',
  backgroundColor: BACKGROUND,
  ios: {
    bundleIdentifier: 'com.kinetia.impulsove',
    supportsTablet: false,
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'Impulso VE usa tu ubicación solo para centrar el mapa y mostrarte eventos deportivos y run clubs cercanos.',
      NSCalendarsUsageDescription:
        'Necesitamos permiso para agendar esta carrera en tu calendario y avisarte antes del evento.',
      NSCalendarsFullAccessUsageDescription:
        'Necesitamos permiso para agendar esta carrera en tu calendario y avisarte antes del evento.',
      NSRemindersUsageDescription:
        'Necesitamos permiso para crear recordatorios antes de tus eventos guardados.',
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'com.kinetia.impulsove',
    adaptiveIcon: {
      backgroundColor: BACKGROUND,
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    permissions: ['READ_CALENDAR', 'WRITE_CALENDAR', 'ACCESS_COARSE_LOCATION', 'POST_NOTIFICATIONS'],
    blockedPermissions: ['ACCESS_BACKGROUND_LOCATION', 'RECORD_AUDIO'],
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
  },
  plugins: [
    'expo-router',
    'expo-image',
    'expo-font',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        resizeMode: 'contain',
        backgroundColor: BACKGROUND,
      },
    ],
    [
      'expo-calendar',
      {
        calendarPermission:
          'Necesitamos permiso para agendar esta carrera en tu calendario y avisarte antes del evento.',
      },
    ],
    [
      'expo-notifications',
      {
        color: '#FF5A1F',
      },
    ],
    [
      'react-native-maps',
      {
        androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY ?? '',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    eas: process.env.EAS_PROJECT_ID ? { projectId: process.env.EAS_PROJECT_ID } : undefined,
  },
});
