'use server';

import type { SupabaseClient } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { geocodeEditionVenue } from '@/lib/geocode';
import { parseReviewEdit } from '@/lib/review-edit';
import { supabaseAdmin } from '@/lib/supabase-admin';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IMAGE_TYPES: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };
const MAX_IMAGE_BYTES = 1024 * 1024;

type Candidate = { id: string; status: string; matched_edition_id: string | null; payload: Record<string, unknown> };

/** Sube la portada (si viene una) y devuelve su URL pública. El nombre es aleatorio, nunca el token. */
async function uploadCover(db: SupabaseClient, formData: FormData): Promise<{ url: string | null; failed: boolean }> {
  const file = formData.get('cover');
  if (!(file instanceof File) || file.size === 0) return { url: null, failed: false };
  const ext = IMAGE_TYPES[file.type];
  if (!ext || file.size > MAX_IMAGE_BYTES) return { url: null, failed: true };
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await db.storage.from('covers').upload(path, file, { contentType: file.type, cacheControl: '31536000' });
  if (error) return { url: null, failed: true };
  return { url: db.storage.from('covers').getPublicUrl(path).data.publicUrl, failed: false };
}

async function setCover(db: SupabaseClient, editionId: string, url: string): Promise<boolean> {
  const { data } = await db.from('event_editions').select('event_id').eq('id', editionId).maybeSingle();
  const eventId = (data as { event_id: string } | null)?.event_id;
  if (!eventId) return false;
  const { error } = await db.from('events').update({ cover_image_url: url }).eq('id', eventId);
  return !error;
}

/**
 * Editar, aprobar o rechazar un candidato. Se llama por POST desde la página de revisión:
 * abrir el enlace del correo nunca decide nada (los escáneres de enlaces solo hacen GET).
 * La autorización es el token del enlace (uuid aleatorio de un solo candidato).
 */
export async function decideCandidate(formData: FormData): Promise<void> {
  const token = String(formData.get('token') ?? '');
  const decision = String(formData.get('decision') ?? '');
  if (!UUID.test(token)) redirect('/');

  const page = `/admin/revision/${token}` as `/admin/revision/${string}`;
  const db = supabaseAdmin();
  if (!db) redirect(`${page}?e=sin_configurar`);

  if (decision === 'reject') {
    const { error } = await db.rpc('ingest_reject_candidate', { p_token: token });
    redirect(error ? `${page}?e=error` : page);
  }

  const { data: row } = await db.from('ingest_candidates').select('id, status, matched_edition_id, payload').eq('review_token', token).maybeSingle();
  const candidate = row as Candidate | null;
  if (!candidate) redirect(`${page}?e=error`);

  // Cambiar solo el banner de un evento ya publicado.
  if (decision === 'cover') {
    if (candidate.status !== 'approved' || !candidate.matched_edition_id) redirect(page);
    const { url } = await uploadCover(db, formData);
    if (!url) redirect(`${page}?e=bad_image`);
    const done = (await setCover(db, candidate.matched_edition_id, url)) &&
      !(await db.from('ingest_candidates').update({ payload: { ...candidate.payload, cover_url: url } }).eq('id', candidate.id)).error;
    redirect(done ? `${page}?ok=cover` : `${page}?e=error`);
  }

  if (decision !== 'approve' && decision !== 'save') redirect(page);
  if (candidate.status === 'approved' || candidate.status === 'rejected') redirect(page);

  // Los run clubs se aprueban tal como llegaron: no tienen editor ni banner.
  if (candidate.payload.kind === 'club') {
    if (decision !== 'approve') redirect(page);
    const { data, error } = await db.rpc('ingest_approve_candidate', { p_token: token });
    const result = (data as { result?: string } | null)?.result;
    if (error || !result) redirect(`${page}?e=error`);
    redirect(result === 'invalid' ? `${page}?e=invalid_club` : page);
  }

  // Primero se guardan las correcciones del revisor; la aprobación publica lo guardado.
  const edit = parseReviewEdit(formData);
  if (!edit.ok) redirect(`${page}?e=${edit.error}`);
  const cover = await uploadCover(db, formData);
  if (cover.failed) redirect(`${page}?e=bad_image`);
  const payload: Record<string, unknown> = { ...candidate.payload, ...edit.patch, ...(cover.url ? { cover_url: cover.url } : {}) };
  const saved = await db.from('ingest_candidates').update({ payload }).eq('id', candidate.id);
  if (saved.error) redirect(`${page}?e=error`);
  if (decision === 'save') redirect(`${page}?ok=saved`);

  const { data, error } = await db.rpc('ingest_approve_candidate', { p_token: token });
  const { result, slug } = (data ?? {}) as { result?: string; slug?: string };
  if (error || !result) redirect(`${page}?e=error`);
  if (result === 'needs_sport' || result === 'invalid') redirect(`${page}?e=${result}`);

  if (result === 'approved' && slug) {
    if (typeof payload.cover_url === 'string') {
      const { data: ed } = await db.from('event_editions').select('id').eq('slug', slug).maybeSingle();
      if (ed) await setCover(db, (ed as { id: string }).id, payload.cover_url);
    }
    // Que el evento tenga pin en el mapa de la app.
    await geocodeEditionVenue(db, slug);
  }
  redirect(page);
}
