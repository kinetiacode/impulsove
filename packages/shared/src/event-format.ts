/**
 * Formato de un evento: cambia los textos y qué datos se destacan.
 *  - race:       carrera o prueba individual (distancias).
 *  - tournament: torneo, copa o liga (categorías con inscripción por equipo/pareja).
 *  - match:      partido o función (local vs visitante, o cartelera) con entradas.
 */
export const EVENT_FORMATS = ['race', 'tournament', 'match'] as const;
export type EventFormat = (typeof EVENT_FORMATS)[number];

export const FORMAT_LABELS: Record<EventFormat, string> = {
  race: 'Carrera o prueba',
  tournament: 'Torneo o copa',
  match: 'Partido o función',
};

export function isEventFormat(value: string | null | undefined): value is EventFormat {
  return value === 'race' || value === 'tournament' || value === 'match';
}

export function normalizeFormat(value: string | null | undefined): EventFormat {
  return isEventFormat(value) ? value : 'race';
}

/** Título de la sección de modalidades en la ficha. */
export function racesSectionTitle(format: EventFormat): string {
  switch (format) {
    case 'match':
      return 'Entradas';
    case 'tournament':
      return 'Categorías e inscripción';
    default:
      return 'Distancias';
  }
}

/** Nota bajo los precios. */
export function priceFootnote(format: EventFormat): string {
  switch (format) {
    case 'match':
      return 'Precios referenciales en USD. Las entradas se compran en la taquilla o canal oficial.';
    case 'tournament':
      return 'Precios referenciales en USD. La inscripción y el pago se hacen con el organizador.';
    default:
      return 'Precios referenciales en USD. El pago se hace directamente con el organizador (referencia en Bs a tasa BCV).';
  }
}

/** Texto del botón principal que lleva al sitio oficial. */
export function registrationLabel(format: EventFormat): string {
  switch (format) {
    case 'match':
      return 'Entradas / Más info';
    case 'tournament':
      return 'Inscribir mi equipo / Más info';
    default:
      return 'Inscribirme / Más info';
  }
}

/** Etiqueta del "próximo" en Mis Eventos. */
export function nextUpLabel(format: EventFormat): string {
  return format === 'match' ? 'Tu próximo partido' : format === 'tournament' ? 'Tu próximo torneo' : 'Tu próximo desafío';
}

export function infoDateLabel(format: EventFormat): string {
  return format === 'match' ? 'Fecha y hora del partido' : 'Fecha y hora';
}

export function venueLabel(format: EventFormat): string {
  return format === 'race' ? 'Punto de salida' : format === 'match' ? 'Estadio o sede' : 'Sede';
}

export function aboutTitle(format: EventFormat): string {
  return format === 'race' ? 'Sobre la carrera' : format === 'match' ? 'Sobre el partido' : 'Sobre el torneo';
}

/**
 * Resumen corto de qué se juega o corre, según el formato: distancias en una carrera,
 * jornada en un partido, primeras categorías en un torneo. Para tarjetas, OG y mockups.
 */
export function editionDetail(
  e: { format?: string | null; races: { label: string }[]; round_label?: string | null },
  separator = ' · ',
): string {
  const f = normalizeFormat(e.format);
  if (f === 'match') return e.round_label ?? '';
  const labels = e.races.map((r) => r.label);
  return (f === 'tournament' ? labels.slice(0, 2) : labels).join(separator);
}
