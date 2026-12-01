import 'react-native-url-polyfill/auto';
import type { Database } from '@impulsove/shared';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env, hasSupabase } from './env';

/** Cliente anónimo: la app no tiene login; la seguridad la da RLS. */
export const supabase: SupabaseClient<Database> | null = hasSupabase
  ? createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
  : null;
