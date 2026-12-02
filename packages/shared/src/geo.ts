/** Estados y ciudades principales de Venezuela. */

export const VENEZUELA_STATES = [
  'Amazonas',
  'Anzoátegui',
  'Apure',
  'Aragua',
  'Barinas',
  'Bolívar',
  'Carabobo',
  'Cojedes',
  'Delta Amacuro',
  'Distrito Capital',
  'Falcón',
  'Guárico',
  'La Guaira',
  'Lara',
  'Mérida',
  'Miranda',
  'Monagas',
  'Nueva Esparta',
  'Portuguesa',
  'Sucre',
  'Táchira',
  'Trujillo',
  'Yaracuy',
  'Zulia',
] as const;

export type VenezuelaState = (typeof VENEZUELA_STATES)[number];

export interface CityMeta {
  /** Slug estable para preferencias locales y push. */
  slug: string;
  name: string;
  /** Estados que cubre la ciudad (Caracas abarca Distrito Capital y municipios de Miranda). */
  states: VenezuelaState[];
  lat: number;
  lng: number;
}

/** Ciudades destacadas en onboarding y filtros rápidos. */
export const FEATURED_CITIES: CityMeta[] = [
  { slug: 'caracas', name: 'Caracas', states: ['Distrito Capital', 'Miranda'], lat: 10.4806, lng: -66.9036 },
  { slug: 'valencia', name: 'Valencia', states: ['Carabobo'], lat: 10.1621, lng: -68.0077 },
  { slug: 'lecheria', name: 'Lechería', states: ['Anzoátegui'], lat: 10.1879, lng: -64.6936 },
  { slug: 'maracaibo', name: 'Maracaibo', states: ['Zulia'], lat: 10.6427, lng: -71.6125 },
  { slug: 'merida', name: 'Mérida', states: ['Mérida'], lat: 8.5897, lng: -71.1561 },
  { slug: 'barquisimeto', name: 'Barquisimeto', states: ['Lara'], lat: 10.0647, lng: -69.3301 },
];

/** Centro geográfico aproximado para "Todo el país". */
export const VENEZUELA_CENTER = { lat: 8.0, lng: -66.0, latitudeDelta: 9, longitudeDelta: 9 } as const;

export function getCity(slug: string | null | undefined): CityMeta | undefined {
  return FEATURED_CITIES.find((c) => c.slug === slug);
}

/** Estados a filtrar a partir de un conjunto de ciudades preferidas (vacío = todo el país). */
export function statesForCities(citySlugs: readonly string[]): VenezuelaState[] {
  const set = new Set<VenezuelaState>();
  for (const slug of citySlugs) getCity(slug)?.states.forEach((s) => set.add(s));
  return [...set];
}

/**
 * La "sede" es solo la ciudad (no se conoce el punto de salida): el pin del mapa marca el centro
 * de la ciudad y la interfaz debe decir que la ubicación es aproximada.
 */
export function isApproximatePlace(venueName: string | null | undefined, city: string | null | undefined): boolean {
  return !!venueName && !!city && venueName.trim().toLowerCase() === city.trim().toLowerCase();
}

export const APPROXIMATE_PLACE_NOTE = 'Ubicación aproximada: confirma el punto de salida con el organizador.';
