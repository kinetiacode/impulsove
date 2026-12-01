import type { ClickAction, Database, DeviceOs, EditionCardRow, Json, RunClubCardRow, SubmissionType } from '@impulsove/shared';

export type FilterArgs = Database['public']['Functions']['count_editions']['Args'];

export interface ClickInput {
  action: ClickAction;
  editionId?: string | null;
  sessionId?: string | null;
  organizerId?: string | null;
}

export interface SubmissionInput {
  type: SubmissionType;
  payload: { [key: string]: Json | undefined };
  editionId?: string | null;
  sessionId?: string | null;
  contact?: string | null;
}

export interface PushRegistration {
  deviceId: string;
  token: string;
  platform: DeviceOs;
  cities: string[];
  sports: string[];
  enabled: boolean;
}

/** Contrato único de datos: Supabase en producción, seed local en modo demo. */
export interface DataSource {
  readonly kind: 'supabase' | 'demo' | 'unconfigured';
  searchEditions(args: FilterArgs, limit: number, offset: number): Promise<EditionCardRow[]>;
  countEditions(args: FilterArgs): Promise<number>;
  getEditionBySlug(slug: string): Promise<EditionCardRow | null>;
  getEditionsByIds(ids: string[]): Promise<EditionCardRow[]>;
  getRunClubs(): Promise<RunClubCardRow[]>;
  trackClick(input: ClickInput & { platform: 'android' | 'ios' | 'web' }): Promise<void>;
  submit(input: SubmissionInput): Promise<void>;
  registerPushToken(input: PushRegistration): Promise<void>;
}

export class DataError extends Error {
  constructor(
    message: string,
    readonly code: 'network' | 'config' | 'server',
  ) {
    super(message);
  }
}
