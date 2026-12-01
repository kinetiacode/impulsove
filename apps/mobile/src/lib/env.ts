import { DEFAULT_WEB_URL, normalizeBaseUrl } from '@impulsove/shared';
import { Platform } from 'react-native';

/**
 * Variables públicas (se incrustan en el bundle). Expo solo las reemplaza con acceso
 * estático `process.env.EXPO_PUBLIC_X`, nunca desestructurando.
 */
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const env = {
  supabaseUrl,
  supabaseAnonKey,
  webUrl: normalizeBaseUrl(process.env.EXPO_PUBLIC_WEB_URL || DEFAULT_WEB_URL),
};

export const hasSupabase = supabaseUrl.length > 0 && supabaseAnonKey.length > 0;

/** Modo demo: solo en desarrollo y sin Supabase configurado (usa el seed exportado). */
export const isDemoMode = !hasSupabase && __DEV__;

export type AppPlatform = 'android' | 'ios' | 'web';
export const appPlatform: AppPlatform = Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';

export const privacyUrl = `${env.webUrl}/privacidad`;
export const publishUrl = `${env.webUrl}/#publicar`;
