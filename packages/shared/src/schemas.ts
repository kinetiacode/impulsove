/** Validaciones Zod compartidas por web (server actions) y mobile (formularios). */
import { z } from 'zod';
import { caracasToday } from './format';
import { SPORT_SLUGS } from './sports';
import { VENEZUELA_STATES } from './geo';

// Todos los mensajes de validación llegan al usuario en español (venezolano, neutro):
// idioma `es` de Zod como base + mensajes propios para los casos que el usuario realmente ve.
z.config({
  ...z.locales.es(),
  customError: (iss) => {
    switch (iss.code) {
      case 'invalid_type':
        // Campo vacío (el formulario omite los vacíos) o tipo equivocado.
        return iss.input === undefined ? 'Este campo es obligatorio' : 'Valor inválido';
      case 'invalid_value':
        return 'Selecciona una opción válida';
      case 'too_small':
        return iss.origin === 'string' ? `Escribe al menos ${String(iss.minimum)} caracteres` : 'Valor demasiado pequeño';
      case 'too_big':
        return iss.origin === 'string' ? `Máximo ${String(iss.maximum)} caracteres` : 'Valor demasiado grande';
      case 'invalid_format':
        if (iss.format === 'email') return 'Correo inválido';
        if (iss.format === 'url') return 'Enlace inválido';
        return 'Formato inválido';
      default:
        return undefined;
    }
  },
});

const trimmed = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const deviceOsSchema = z.enum(['ios', 'android'], { message: 'Indica si usas iPhone o Android' });

export const instagramHandleSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/.*$/, ''))
  .pipe(z.string().regex(/^[A-Za-z0-9._]{1,30}$/, 'Usuario de Instagram inválido'));

export const httpUrlSchema = z
  .string()
  .trim()
  .url('Enlace inválido')
  .refine((v) => /^https?:\/\//i.test(v), 'El enlace debe empezar por http(s)://');

// -----------------------------------------------------------------------------
// Lista de espera (landing)
// -----------------------------------------------------------------------------
export const waitlistSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo inválido').max(254),
  deviceOs: deviceOsSchema,
  city: optionalText(80),
});
export type WaitlistInput = z.input<typeof waitlistSchema>;

// -----------------------------------------------------------------------------
// "Publica tu evento o Run Club gratis" (landing) y "Sugerir" (app)
// -----------------------------------------------------------------------------
/** Valor de `sport` para deportes que no están en el catálogo; el nombre va en `otherSport`. */
export const OTHER_SPORT = 'otro';

/** Valor de `price` cuando el evento es gratis. */
export const FREE_PRICE = 'Gratis';

export const eventSubmissionSchema = z
  .object({
  kind: z.literal('new_event'),
  title: trimmed(140).min(3, 'Escribe el nombre del evento'),
  sport: z.enum([...SPORT_SLUGS, OTHER_SPORT], { error: 'Selecciona el deporte' }),
  otherSport: optionalText(60),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida'),
  time: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Hora inválida')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  city: trimmed(80).min(2, 'Indica la ciudad'),
  state: z.enum(VENEZUELA_STATES).optional(),
  venue: optionalText(160),
  distances: optionalText(120),
  // Un número en USD, o "Gratis" (el check del formulario). Vacío = precio no informado.
  price: optionalText(120).refine((p) => !p || p === FREE_PRICE || /^\d{1,5}([.,]\d{1,2})?$/.test(p), 'Escribe solo el número, en USD'),
  registrationUrl: httpUrlSchema.optional().or(z.literal('').transform(() => undefined)),
  instagram: instagramHandleSchema.optional().or(z.literal('').transform(() => undefined)),
  organizerName: optionalText(120),
  notes: optionalText(1000),
  })
  .refine((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d.date) || d.date >= caracasToday(), {
    path: ['date'],
    message: 'La fecha no puede ser pasada',
    when: () => true,
  })
  .refine((d) => d.sport !== OTHER_SPORT || (d.otherSport?.length ?? 0) >= 2, {
    path: ['otherSport'],
    message: 'Cuéntanos qué deporte es',
    // Por defecto Zod omite esta regla si otro campo ya falló; así el error sale junto a los demás.
    when: () => true,
  });

export const clubSubmissionSchema = z.object({
  kind: z.literal('new_club'),
  title: trimmed(140).min(3, 'Escribe el nombre del run club'),
  dayOfWeek: z.coerce.number().int().min(0).max(6),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Hora inválida'),
  city: trimmed(80).min(2, 'Indica la ciudad'),
  state: z.enum(VENEZUELA_STATES).optional(),
  meetingPoint: trimmed(160).min(3, 'Indica el punto de encuentro'),
  pace: optionalText(120),
  instagram: instagramHandleSchema.optional().or(z.literal('').transform(() => undefined)),
  notes: optionalText(1000),
});

export const publishSubmissionSchema = z.discriminatedUnion('kind', [eventSubmissionSchema, clubSubmissionSchema]);
export type PublishSubmissionInput = z.input<typeof publishSubmissionSchema>;
export type PublishSubmission = z.output<typeof publishSubmissionSchema>;

export const contactInfoSchema = optionalText(200);

// -----------------------------------------------------------------------------
// "Reportar un error en esta info" (app, ficha de evento o run club)
// -----------------------------------------------------------------------------
export const ERROR_REPORT_REASONS = [
  { value: 'date', label: 'Fecha u hora incorrecta' },
  { value: 'location', label: 'Ubicación incorrecta' },
  { value: 'price', label: 'Precio o distancias' },
  { value: 'link', label: 'Enlace de inscripción roto' },
  { value: 'cancelled', label: 'El evento se canceló' },
  { value: 'other', label: 'Otro' },
] as const;

export const errorReportSchema = z.object({
  reason: z.enum(ERROR_REPORT_REASONS.map((r) => r.value) as [string, ...string[]]),
  message: trimmed(1000).min(5, 'Cuéntanos qué está mal'),
  editionId: z.string().uuid().optional(),
  sessionId: z.string().uuid().optional(),
  contact: contactInfoSchema,
});
export type ErrorReportInput = z.input<typeof errorReportSchema>;
