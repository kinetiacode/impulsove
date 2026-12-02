import 'server-only';
import type { Database } from '@impulsove/shared';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { hasSupabase, supabaseEnv } from './env';

let client: SupabaseClient<Database> | null = null;

/** Cliente anónimo de servidor (sin sesión): la seguridad la da RLS. */
export function supabase(): SupabaseClient<Database> | null {
  if (!hasSupabase) return null;
  client ??= createClient<Database>(supabaseEnv.url, supabaseEnv.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}
