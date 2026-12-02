/**
 * Tipos de la base de datos en el formato de `supabase gen types typescript`.
 * Mantener sincronizado con `supabase/migrations/`. Para regenerar con un proyecto enlazado:
 *   supabase gen types typescript --linked --schema public > packages/shared/src/database.types.ts
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type DeviceOs = 'ios' | 'android';
export type ClickAction = 'register_click' | 'whatsapp_share' | 'calendar_save' | 'map_open' | 'instagram_click';
export type EditionStatus = 'draft' | 'published' | 'cancelled' | 'archived';
export type SubmissionType = 'new_event' | 'new_club' | 'error_report';
export type SubmissionStatus = 'pending' | 'reviewed' | 'approved' | 'rejected';
export type ClickPlatform = 'android' | 'ios' | 'web';
export type SubmissionSource = 'app' | 'web';

/** Modalidad serializada dentro de `edition_cards.races`. */
export type RaceJson = {
  id: string;
  label: string;
  distance_km: number | null;
  price_usd: number | null;
  is_free: boolean;
  price_notes: string | null;
};

export type EditionCardRow = {
  id: string;
  slug: string;
  title: string;
  year: number;
  status: EditionStatus;
  starts_at: string;
  ends_at: string | null;
  registration_url: string | null;
  last_verified_at: string;
  cover_image_url: string | null;
  event_id: string;
  event_slug: string;
  description: string | null;
  surface_type: string | null;
  is_featured: boolean;
  sport_slug: string;
  sport_name: string;
  sport_color: string;
  organizer_id: string | null;
  organizer_name: string | null;
  organizer_slug: string | null;
  organizer_instagram: string | null;
  organizer_website: string | null;
  organizer_whatsapp: string | null;
  organizer_logo_url: string | null;
  organizer_verified: boolean;
  venue_id: string | null;
  venue_name: string | null;
  venue_address: string | null;
  city: string | null;
  state: string | null;
  lat: number | null;
  lng: number | null;
  google_maps_url: string | null;
  races: RaceJson[];
  distances: number[];
  min_price_usd: number | null;
  is_free: boolean;
  /** race = carrera, tournament = torneo o copa, match = partido o función. */
  format: 'race' | 'tournament' | 'match';
  home_team: string | null;
  away_team: string | null;
  /** Jornada, fase o cartelera ("Jornada 14", "Cartelera de 8 peleas"). */
  round_label: string | null;
  sport_category: string;
};

export type RunClubCardRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  day_of_week: number;
  start_time: string;
  meeting_point: string;
  city: string;
  state: string;
  lat: number | null;
  lng: number | null;
  google_maps_url: string | null;
  instagram_handle: string | null;
  pace_info: string | null;
  distance_label: string | null;
  last_verified_at: string;
  organizer_id: string | null;
  organizer_name: string | null;
  organizer_verified: boolean;
  sport_slug: string;
  sport_name: string;
  sport_color: string;
  sport_category: string;
};

type FilterArgs = {
  p_sports?: string[] | null;
  p_states?: string[] | null;
  p_cost?: 'all' | 'free' | 'paid';
  p_distances?: string[] | null;
  p_from?: string | null;
  p_to?: string | null;
  p_query?: string | null;
  p_featured_only?: boolean;
};

type Table<Row, Insert, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      sports: Table<
        { id: string; slug: string; name: string; color: string; icon: string | null; sort_order: number; category: string },
        { id?: string; slug: string; name: string; color: string; icon?: string | null; sort_order?: number; category?: string }
      >;
      organizers: Table<
        {
          id: string;
          name: string;
          slug: string;
          instagram_handle: string | null;
          website_url: string | null;
          whatsapp_phone: string | null;
          logo_url: string | null;
          is_verified: boolean;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          name: string;
          slug: string;
          instagram_handle?: string | null;
          website_url?: string | null;
          whatsapp_phone?: string | null;
          logo_url?: string | null;
          is_verified?: boolean;
        }
      >;
      venues: Table<
        {
          id: string;
          name: string;
          city: string;
          state: string;
          address: string | null;
          lat: number | null;
          lng: number | null;
          geom: unknown;
          google_maps_url: string | null;
          created_at: string;
        },
        {
          id?: string;
          name: string;
          city: string;
          state: string;
          address?: string | null;
          lat?: number | null;
          lng?: number | null;
          google_maps_url?: string | null;
        }
      >;
      events: Table<
        {
          id: string;
          slug: string;
          title: string;
          description: string | null;
          sport_id: string;
          organizer_id: string | null;
          surface_type: string | null;
          is_featured: boolean;
          format: 'race' | 'tournament' | 'match';
          cover_image_url: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          slug: string;
          title: string;
          description?: string | null;
          sport_id: string;
          organizer_id?: string | null;
          surface_type?: string | null;
          is_featured?: boolean;
          format?: 'race' | 'tournament' | 'match';
          cover_image_url?: string | null;
        }
      >;
      event_editions: Table<
        {
          id: string;
          event_id: string;
          venue_id: string | null;
          slug: string;
          year: number;
          title: string;
          starts_at: string;
          ends_at: string | null;
          registration_url: string | null;
          cover_image_url: string | null;
          status: EditionStatus;
          last_verified_at: string;
          home_team: string | null;
          away_team: string | null;
          round_label: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          event_id: string;
          venue_id?: string | null;
          slug: string;
          year: number;
          title: string;
          starts_at: string;
          ends_at?: string | null;
          registration_url?: string | null;
          cover_image_url?: string | null;
          status?: EditionStatus;
          last_verified_at?: string;
          home_team?: string | null;
          away_team?: string | null;
          round_label?: string | null;
        }
      >;
      event_races: Table<
        {
          id: string;
          edition_id: string;
          label: string;
          distance_km: number | null;
          price_usd: number | null;
          is_free: boolean;
          price_notes: string | null;
          sort_order: number;
        },
        {
          id?: string;
          edition_id: string;
          label: string;
          distance_km?: number | null;
          price_usd?: number | null;
          is_free?: boolean;
          price_notes?: string | null;
          sort_order?: number;
        }
      >;
      recurring_sessions: Table<
        {
          id: string;
          sport_id: string;
          slug: string;
          organizer_id: string | null;
          title: string;
          description: string | null;
          day_of_week: number;
          start_time: string;
          meeting_point: string;
          city: string;
          state: string;
          lat: number | null;
          lng: number | null;
          geom: unknown;
          google_maps_url: string | null;
          instagram_handle: string | null;
          pace_info: string | null;
          distance_label: string | null;
          is_active: boolean;
          last_verified_at: string;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          sport_id: string;
          slug: string;
          organizer_id?: string | null;
          title: string;
          description?: string | null;
          day_of_week: number;
          start_time: string;
          meeting_point: string;
          city: string;
          state: string;
          lat?: number | null;
          lng?: number | null;
          google_maps_url?: string | null;
          instagram_handle?: string | null;
          pace_info?: string | null;
          distance_label?: string | null;
          is_active?: boolean;
        }
      >;
      push_tokens: Table<
        {
          id: string;
          device_id: string;
          token: string;
          platform: DeviceOs;
          cities: string[];
          sports: string[];
          is_enabled: boolean;
          created_at: string;
          updated_at: string;
        },
        never,
        never
      >;
      submissions: Table<
        {
          id: string;
          type: SubmissionType;
          source: SubmissionSource;
          related_edition_id: string | null;
          related_session_id: string | null;
          payload: Json;
          contact_info: string | null;
          status: SubmissionStatus;
          created_at: string;
        },
        {
          type: SubmissionType;
          source?: SubmissionSource;
          related_edition_id?: string | null;
          related_session_id?: string | null;
          payload: Json;
          contact_info?: string | null;
        },
        never
      >;
      waitlist_leads: Table<
        { id: string; email: string; device_os: DeviceOs; city: string | null; created_at: string },
        never,
        never
      >;
      click_events: Table<
        {
          id: string;
          edition_id: string | null;
          recurring_session_id: string | null;
          organizer_id: string | null;
          action: ClickAction;
          platform: ClickPlatform | null;
          created_at: string;
        },
        {
          edition_id?: string | null;
          recurring_session_id?: string | null;
          organizer_id?: string | null;
          action: ClickAction;
          platform?: ClickPlatform | null;
        },
        never
      >;
    };
    Views: {
      edition_cards: { Row: EditionCardRow; Relationships: [] };
      run_club_cards: { Row: RunClubCardRow; Relationships: [] };
    };
    Functions: {
      search_editions: {
        Args: FilterArgs & { p_limit?: number; p_offset?: number };
        Returns: EditionCardRow[];
      };
      count_editions: { Args: FilterArgs; Returns: number };
      register_push_token: {
        Args: {
          p_device_id: string;
          p_token: string;
          p_platform: DeviceOs;
          p_cities?: string[];
          p_sports?: string[];
          p_is_enabled?: boolean;
        };
        Returns: undefined;
      };
      join_waitlist: {
        Args: { p_email: string; p_device_os: DeviceOs; p_city?: string | null };
        Returns: boolean;
      };
      caracas_today_start: { Args: Record<string, never>; Returns: string };
    };
    Enums: {
      device_os: DeviceOs;
      click_action: ClickAction;
      edition_status: EditionStatus;
      submission_type: SubmissionType;
      submission_status: SubmissionStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
