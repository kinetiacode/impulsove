'use server';

import { redirect } from 'next/navigation';
import { geocodeEditionVenue } from '@/lib/geocode';
import { supabaseAdmin } from '@/lib/supabase-admin';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Aprobar o rechazar un candidato de la ingesta. Se llama por POST desde la página de revisión:
 * abrir el enlace del correo nunca decide nada (los escáneres de enlaces solo hacen GET).
 * La autorización es el token del enlace (uuid aleatorio de un solo candidato).
 */
export async function decideCandidate(formData: FormData): Promise<void> {
  const token = String(formData.get('token') ?? '');
  const decision = formData.get('decision') === 'approve' ? 'approve' : 'reject';
  if (!UUID.test(token)) redirect('/');

  const db = supabaseAdmin();
  if (!db) redirect(`/admin/revision/${token}?e=sin_configurar`);

  const fn = decision === 'approve' ? 'ingest_approve_candidate' : 'ingest_reject_candidate';
  const { data, error } = await db.rpc(fn, { p_token: token });
  const result = (data as { result?: string } | null)?.result;
  if (error || !result) redirect(`/admin/revision/${token}?e=error`);

  // Que el evento tenga pin en el mapa de la app.
  const slug = (data as { slug?: string } | null)?.slug;
  if (result === 'approved' && slug) await geocodeEditionVenue(db, slug);

  redirect(result === 'needs_sport' || result === 'invalid' ? `/admin/revision/${token}?e=${result}` : `/admin/revision/${token}`);
}
