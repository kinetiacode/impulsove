import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppShareMessage,
  dateRangeBounds,
  formatBsReference,
  formatEventDateTime,
  formatLongDate,
  formatNextSession,
  formatTimeOfDay,
  formatUsd,
  formatVerified,
  formatWeeklySchedule,
  getCountdown,
  caracasToday,
  googleMapsEmbedUrl,
  instagramUrl,
  priceSummary,
  publishSubmissionSchema,
  statesForCities,
  toRpcArgs,
  EMPTY_FILTERS,
  waitlistSchema,
  type EditionCardRow,
} from './index';

// Domingo 22 nov 2026, 10:00 a.m. en Caracas (14:00 UTC)
const NOW = new Date('2026-11-22T14:00:00Z');

describe('fechas en hora de Venezuela', () => {
  it('formatea fecha corta + hora', () => {
    expect(formatEventDateTime('2026-11-29T06:00:00-04:00')).toBe('Dom 29 Nov · 6:00 a.m.');
  });
  it('no se corre de día cerca de medianoche UTC', () => {
    // 22:30 en Caracas = 02:30 UTC del día siguiente
    expect(formatEventDateTime('2026-12-05T02:30:00Z')).toBe('Vie 4 Dic · 10:30 p.m.');
  });
  it('fecha larga', () => {
    expect(formatLongDate('2026-11-29T06:00:00-04:00')).toBe('Domingo 29 de noviembre, 2026');
  });
  it('hora de columna time', () => {
    expect(formatTimeOfDay('18:30:00')).toBe('6:30 p.m.');
    expect(formatTimeOfDay('00:15:00')).toBe('12:15 a.m.');
    expect(formatTimeOfDay('12:00:00')).toBe('12:00 p.m.');
  });
});

describe('cuenta regresiva', () => {
  it('días naturales', () => {
    expect(getCountdown('2026-11-29T06:00:00-04:00', NOW).label).toBe('Faltan 7 días');
  });
  it('mañana y hoy', () => {
    expect(getCountdown('2026-11-23T06:00:00-04:00', NOW).label).toBe('Mañana');
    expect(getCountdown('2026-11-22T18:00:00-04:00', NOW).label).toBe('Hoy');
  });
  it('el mismo día sigue siendo "Hoy" aunque ya empezó', () => {
    const c = getCountdown('2026-11-22T06:00:00-04:00', NOW);
    expect(c.label).toBe('Hoy');
    expect(c.isPast).toBe(false);
  });
  it('finalizado', () => {
    expect(getCountdown('2026-11-20T06:00:00-04:00', NOW).isPast).toBe(true);
  });
  it('componentes exactos', () => {
    const c = getCountdown('2026-11-30T15:30:00-04:00', NOW);
    expect([c.days, c.hours, c.minutes]).toEqual([8, 5, 30]);
  });
});

describe('run clubs', () => {
  it('próxima sesión', () => {
    expect(formatNextSession(4, '18:30:00', NOW)).toBe('Jueves · 6:30 p.m.');
    expect(formatNextSession(0, '18:00:00', NOW)).toBe('Hoy · 6:00 p.m.');
    expect(formatNextSession(1, '06:30:00', NOW)).toBe('Mañana · 6:30 a.m.');
    // Domingo 6:00 a.m. ya pasó → el próximo domingo
    expect(formatNextSession(0, '06:00:00', NOW)).toBe('Domingo · 6:00 a.m.');
  });
  it('horario semanal', () => {
    expect(formatWeeklySchedule(4, '18:30')).toBe('Todos los jueves · 6:30 p.m.');
    expect(formatWeeklySchedule(6, '06:00')).toBe('Sábados · 6:00 a.m.');
  });
});

describe('precios', () => {
  it('USD con convención venezolana', () => {
    expect(formatUsd(35)).toBe('$35');
    expect(formatUsd(25.5)).toBe('$25,50');
    expect(formatBsReference(10, 245.67)).toBe('≈ Bs. 2.456,70');
  });
  it('resumen de precio', () => {
    const races = [
      { id: '1', label: '5K', distance_km: 5, price_usd: 25, is_free: false, price_notes: null },
      { id: '2', label: '10K', distance_km: 10, price_usd: 35, is_free: false, price_notes: null },
    ];
    expect(priceSummary({ is_free: false, min_price_usd: 25, races })).toBe('Desde $25');
    expect(priceSummary({ is_free: false, min_price_usd: 25, races: races.slice(0, 1) })).toBe('$25');
    expect(priceSummary({ is_free: true, min_price_usd: null })).toBe('GRATIS');
    expect(priceSummary({ is_free: false, min_price_usd: null })).toBeNull();
  });
  it('verificado', () => {
    expect(formatVerified('2026-11-20T12:00:00Z', NOW)).toBe('Verificado hace 2 días');
    expect(formatVerified('2026-11-22T12:00:00Z', NOW)).toBe('Verificado hoy');
  });
});

describe('filtros', () => {
  it('ciudad → estados', () => {
    expect(statesForCities(['caracas'])).toEqual(['Distrito Capital', 'Miranda']);
  });
  it('fin de semana estando en domingo empieza hoy', () => {
    const { from, to } = dateRangeBounds('weekend', NOW);
    expect(from).toBe('2026-11-22T04:00:00.000Z');
    expect(to).toBe('2026-11-23T04:00:00.000Z');
  });
  it('fin de semana desde un miércoles', () => {
    const { from, to } = dateRangeBounds('weekend', new Date('2026-11-25T14:00:00Z'));
    expect(from).toBe('2026-11-27T04:00:00.000Z');
    expect(to).toBe('2026-11-30T04:00:00.000Z');
  });
  it('este mes', () => {
    expect(dateRangeBounds('month', NOW).to).toBe('2026-12-01T04:00:00.000Z');
  });
  it('args de RPC', () => {
    const args = toRpcArgs({ ...EMPTY_FILTERS, cities: ['valencia'], sports: ['trail'], query: '  ávila ' }, NOW);
    expect(args).toMatchObject({ p_states: ['Carabobo'], p_sports: ['trail'], p_query: 'ávila', p_cost: 'all' });
  });
});

describe('WhatsApp', () => {
  it('mensaje con formato del blueprint', () => {
    const edition = {
      title: 'La Media Hipereventos 21K',
      slug: 'la-media-hipereventos-2026',
      starts_at: '2026-11-29T06:00:00-04:00',
      venue_name: 'Av. Río de Janeiro, Las Mercedes',
      city: 'Caracas',
      sport_slug: 'running',
      is_free: false,
      min_price_usd: 25,
      races: [
        { id: '1', label: '5K', distance_km: 5, price_usd: 25, is_free: false, price_notes: null },
        { id: '2', label: '21K', distance_km: 21.1, price_usd: 35, is_free: false, price_notes: null },
      ],
    } satisfies Partial<EditionCardRow>;
    expect(buildWhatsAppShareMessage(edition, 'https://rutave.app/')).toBe(
      [
        '🏃 *La Media Hipereventos 21K* (5K · 21K)',
        '📅 Dom 29 Nov · 6:00 a.m.',
        '📍 Av. Río de Janeiro, Las Mercedes, Caracas',
        '💰 Desde $25',
        '',
        'Ver detalles e inscripción aquí:',
        'https://rutave.app/e/la-media-hipereventos-2026',
      ].join('\n'),
    );
  });
});

describe('links', () => {
  it('instagram normaliza @ y URLs', () => {
    expect(instagramUrl('@hipereventos')).toBe('https://www.instagram.com/hipereventos/');
    expect(instagramUrl('https://instagram.com/hipereventos/?hl=es')).toBe('https://www.instagram.com/hipereventos/');
    expect(instagramUrl(null)).toBeNull();
  });
});

describe('schemas', () => {
  it('waitlist exige SO', () => {
    expect(waitlistSchema.safeParse({ email: 'a@b.co' }).success).toBe(false);
    expect(waitlistSchema.parse({ email: ' A@B.co ', deviceOs: 'ios' }).email).toBe('a@b.co');
  });
  it('los mensajes de validación están en español', () => {
    const r = publishSubmissionSchema.safeParse({ kind: 'new_event' });
    expect(r.success).toBe(false);
    if (!r.success) {
      const messages = r.error.issues.map((i) => i.message);
      expect(messages).toContain('Este campo es obligatorio');
      expect(messages.join(' ')).not.toMatch(/Invalid|expected|received/i);
    }
  });
  it('el deporte es obligatorio (clasifica el evento)', () => {
    const r = publishSubmissionSchema.safeParse({ kind: 'new_event', title: 'Evento sin deporte', date: '2027-01-10', city: 'Caracas' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.find((i) => i.path[0] === 'sport')?.message).toBe('Selecciona el deporte');
  });
  it('deporte "otro" exige describirlo', () => {
    const base = { kind: 'new_event', title: 'Clase abierta de yoga', sport: 'otro', date: '2027-01-10', city: 'Caracas' };
    expect(publishSubmissionSchema.safeParse(base).success).toBe(false);
    expect(publishSubmissionSchema.safeParse({ ...base, otherSport: ' ' }).success).toBe(false);
    const ok = publishSubmissionSchema.safeParse({ ...base, otherSport: ' Yoga ' });
    expect(ok.success).toBe(true);
    if (ok.success && ok.data.kind === 'new_event') expect(ok.data.otherSport).toBe('Yoga');
  });
  it('publicar evento', () => {
    const r = publishSubmissionSchema.safeParse({
      kind: 'new_event',
      title: 'Carrera de prueba',
      sport: 'running',
      date: '2027-01-10',
      city: 'Valencia',
      instagram: '@mi.club',
      registrationUrl: '',
    });
    expect(r.success).toBe(true);
    if (r.success && r.data.kind === 'new_event') expect(r.data.instagram).toBe('mi.club');
  });
});

describe('mapa incrustado', () => {
  it('usa coordenadas si existen', () => {
    expect(googleMapsEmbedUrl({ lat: 10.49, lng: -66.89 })).toBe('https://www.google.com/maps?q=10.49,-66.89&z=15&output=embed');
  });
  it('cae al texto del lugar y escapa caracteres', () => {
    expect(googleMapsEmbedUrl({ query: 'Estadio Universitario, Caracas' })).toBe(
      'https://www.google.com/maps?q=Estadio%20Universitario%2C%20Caracas&z=15&output=embed',
    );
    expect(googleMapsEmbedUrl({})).toBeNull();
  });
});

describe('fecha de eventos publicados', () => {
  const base = { kind: 'new_event' as const, title: 'Gran Carrera', sport: 'running', city: 'Caracas' };
  it('caracasToday usa la hora de Venezuela', () => {
    expect(caracasToday(new Date('2026-12-02T02:30:00Z'))).toBe('2026-12-01');
    expect(caracasToday(new Date('2026-12-02T05:00:00Z'))).toBe('2026-12-02');
  });
  it('rechaza fechas pasadas y acepta hoy o futuras', () => {
    const hoy = caracasToday();
    expect(publishSubmissionSchema.safeParse({ ...base, date: '2020-01-01' }).success).toBe(false);
    expect(publishSubmissionSchema.safeParse({ ...base, date: hoy }).success).toBe(true);
    expect(publishSubmissionSchema.safeParse({ ...base, date: '2099-01-01' }).success).toBe(true);
  });

  it('precio: acepta números en USD o "Gratis" y rechaza texto', () => {
    const at = (price: string) => publishSubmissionSchema.safeParse({ ...base, date: '2099-01-01', price }).success;
    expect(at('25')).toBe(true);
    expect(at('25,50')).toBe(true);
    expect(at('12.5')).toBe(true);
    expect(at('Gratis')).toBe(true);
    expect(at('veinte')).toBe(false);
    expect(at('ddd')).toBe(false);
  });
});
