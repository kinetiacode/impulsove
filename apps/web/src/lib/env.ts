import { DEFAULT_WEB_URL, normalizeBaseUrl } from '@impulsove/shared';

/** URL pública del sitio (Open Graph, enlaces de WhatsApp, canonical). */
export function siteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined);
  return normalizeBaseUrl(fromEnv ?? DEFAULT_WEB_URL);
}

export const supabaseEnv = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
};

export const hasSupabase = supabaseEnv.url.length > 0 && supabaseEnv.anonKey.length > 0;

/** Modo demo: solo en desarrollo sin Supabase (usa el seed exportado en @impulsove/shared/demo). */
export const isDemoMode = !hasSupabase && process.env.NODE_ENV !== 'production';

/** Enlaces de tiendas: vacíos → la web muestra "Avísame al lanzar" (nunca un botón muerto). */
export const storeLinks = {
  android: process.env.NEXT_PUBLIC_PLAY_STORE_URL || null,
  ios: process.env.NEXT_PUBLIC_APP_STORE_URL || null,
};

/** Correo de contacto para privacidad / derechos ARCO. */
export const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL || null;
