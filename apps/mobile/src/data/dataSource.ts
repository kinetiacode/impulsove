import { hasSupabase, isDemoMode } from '@/lib/env';
import { demoSource } from './demoSource';
import { DataError, type DataSource } from './source';
import { supabaseSource } from './supabaseSource';

const unconfigured: DataSource = {
  kind: 'unconfigured',
  searchEditions: () => Promise.reject(new DataError('Configuración incompleta', 'config')),
  countEditions: () => Promise.reject(new DataError('Configuración incompleta', 'config')),
  getEditionBySlug: () => Promise.reject(new DataError('Configuración incompleta', 'config')),
  getEditionsByIds: () => Promise.reject(new DataError('Configuración incompleta', 'config')),
  getRunClubs: () => Promise.reject(new DataError('Configuración incompleta', 'config')),
  trackClick: () => Promise.resolve(),
  submit: () => Promise.reject(new DataError('Configuración incompleta', 'config')),
  registerPushToken: () => Promise.resolve(),
};

export const data: DataSource = hasSupabase ? supabaseSource : isDemoMode ? demoSource : unconfigured;



