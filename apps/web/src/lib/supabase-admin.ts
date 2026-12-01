import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

/**
 * Cliente con la clave de servicio: SOLO para la revisión de candidatos (/admin/revision).
 * `server-only` impide importarlo desde el cliente y la clave no lleva prefijo NEXT_PUBLIC_.
 * Sin tipos generados a propósito: las tablas de ingesta no son parte del contrato público.
 */
export function supabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  return client;
}
