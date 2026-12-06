'use server';

import { publishSubmissionSchema, waitlistSchema } from '@impulsove/shared';
import { headers } from 'next/headers';
import type { FormState } from '@/lib/form-state';
import { welcomeEmail } from '@/lib/emails';
import { isDemoMode, siteUrl } from '@/lib/env';
import { supabase } from '@/lib/supabase';

/**
 * Server Actions públicas (sin login). Son alcanzables por POST directo, así que:
 * validación Zod compartida, honeypot anti-bots y la BD solo acepta lo que permite RLS.
 */

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const key = String(i.path[0] ?? 'form');
    out[key] ??= i.message;
  }
  return out;
}

/** Devuelve lo que el usuario escribió para no perderlo tras un error (React resetea el form). */
function echo(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of formData.entries()) {
    if (!k.startsWith('$') && k !== 'website' && typeof v === 'string') out[k] = v;
  }
  return out;
}

/** Campo trampa invisible: los humanos no lo llenan. */
function isBot(formData: FormData): boolean {
  return String(formData.get('website') ?? '').trim().length > 0;
}

function unavailable(formData: FormData): FormState {
  return { status: 'error', message: 'El servicio no está disponible en este momento. Inténtalo más tarde.', values: echo(formData) };
}

async function sendWelcomeEmail(email: string, deviceOs: 'ios' | 'android') {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  // El correo es opcional: nunca rompe el alta, pero todo fallo queda en los logs del Worker.
  // Los logs no llevan la dirección de quien se inscribe.
  if (!key || !from) {
    console.error('[waitlist-email] no enviado: falta RESEND_API_KEY o RESEND_FROM');
    return;
  }
  const mail = welcomeEmail(deviceOs === 'ios' ? 'iPhone' : 'Android', siteUrl());
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: email, subject: mail.subject, html: mail.html, text: mail.text }),
      signal: AbortSignal.timeout(5000),
    });
    // `fetch` no lanza error con un 4xx/5xx: hay que mirar el estado.
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).replace(/[^\s"'<>]+@[^\s"'<>]+/g, '[correo]').slice(0, 300);
      console.error(`[waitlist-email] Resend respondió ${res.status}: ${detail}`);
    }
  } catch (error) {
    console.error('[waitlist-email] no se pudo contactar a Resend:', error instanceof Error ? error.name : 'error desconocido');
  }
}

export async function joinWaitlist(_prev: FormState, formData: FormData): Promise<FormState> {
  if (isBot(formData)) return { status: 'success', message: '¡Listo! Te avisaremos al lanzar.' };

  const parsed = waitlistSchema.safeParse({
    email: formData.get('email'),
    deviceOs: formData.get('deviceOs') ?? undefined,
    city: formData.get('city') ?? undefined,
  });
  if (!parsed.success) {
    return { status: 'error', message: 'Revisa los datos del formulario.', fieldErrors: fieldErrors(parsed.error.issues), values: echo(formData) };
  }
  const { email, deviceOs, city } = parsed.data;
  // País de la visita según Cloudflare ('XX' = desconocido, 'T1' = Tor).
  const geo = (await headers()).get('cf-ipcountry')?.toUpperCase() ?? '';
  const country = /^[A-Z]{2}$/.test(geo) && geo !== 'XX' ? geo : null;

  const db = supabase();
  if (!db) {
    if (!isDemoMode) return unavailable(formData);
    console.log('[demo] waitlist', { deviceOs, city });
    return { status: 'success', message: '¡Listo! Te avisaremos apenas lancemos.' };
  }

  const { data: isNew, error } = await db.rpc('join_waitlist', { p_email: email, p_device_os: deviceOs, p_city: city ?? null, p_country: country });
  if (error) return { status: 'error', message: 'No pudimos registrarte. Inténtalo de nuevo en un momento.', values: echo(formData) };
  if (isNew) await sendWelcomeEmail(email, deviceOs);
  return {
    status: 'success',
    message: isNew ? '¡Listo! Te avisaremos apenas lancemos.' : 'Ya estabas en la lista: actualizamos tus datos.',
  };
}

/** Versión del texto de autorización de PublishForm: cámbiala si cambia la redacción. */
const PUBLISH_CONSENT_VERSION = '2026-12-05';

export async function publishEvent(_prev: FormState, formData: FormData): Promise<FormState> {
  if (isBot(formData)) return { status: 'success', message: '¡Gracias! Lo revisaremos pronto.' };

  const kind = formData.get('kind') === 'new_club' ? 'new_club' : 'new_event';
  // Campos vacíos = ausentes (los enums opcionales, como `state`, no aceptan "").
  const raw = Object.fromEntries(
    [...formData.entries()].filter(([k, v]) => !k.startsWith('$') && k !== 'website' && k !== 'contact' && k !== 'consent' && String(v).trim() !== ''),
  );
  const parsed = publishSubmissionSchema.safeParse({ ...raw, kind });
  if (!parsed.success) {
    return { status: 'error', message: 'Revisa los campos marcados.', fieldErrors: fieldErrors(parsed.error.issues), values: echo(formData) };
  }
  const contact = String(formData.get('contact') ?? '').trim().slice(0, 200);
  const consented = formData.get('consent') === 'yes';
  if (contact.length < 5 || !consented) {
    return {
      status: 'error',
      message: contact.length < 5 ? 'Déjanos un contacto para verificar.' : 'Confirma que puedes publicar este evento.',
      fieldErrors: {
        ...(contact.length < 5 ? { contact: 'Escribe tu correo o WhatsApp' } : {}),
        ...(!consented ? { consent: 'Necesitamos tu confirmación para publicarlo' } : {}),
      },
      values: echo(formData),
    };
  }

  const db = supabase();
  if (!db) {
    if (!isDemoMode) return unavailable(formData);
    console.log('[demo] submission', { kind, title: parsed.data.title });
    return { status: 'success', message: '¡Gracias! Lo verificamos y lo publicamos en Impulso VE.' };
  }

  const { error } = await db.from('submissions').insert({
    type: kind,
    source: 'web',
    // Constancia de la autorización (qué texto aceptó y cuándo), por si el organizador la reclama.
    payload: JSON.parse(JSON.stringify({ ...parsed.data, consent: { accepted_at: new Date().toISOString(), version: PUBLISH_CONSENT_VERSION } })),
    contact_info: contact,
  });
  if (error) return { status: 'error', message: 'No pudimos enviar tu evento. Inténtalo de nuevo.', values: echo(formData) };
  return { status: 'success', message: '¡Gracias! Lo verificamos con tu contacto y lo publicamos en Impulso VE.' };
}
