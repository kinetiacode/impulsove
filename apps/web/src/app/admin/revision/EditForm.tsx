import { caracasParts, SPORT_LIST, VENEZUELA_STATES } from '@impulsove/shared';
import type { ReactNode } from 'react';
import { buttonClasses, Card } from '@/components/ui';
import { MAX_RACES, type ReviewRace } from '@/lib/review-edit';
import { decideCandidate } from './actions';

export interface EditablePayload {
  title?: string;
  sport_guess?: string | null;
  starts_at?: string;
  venue_name?: string | null;
  city?: string | null;
  state?: string | null;
  registration_url?: string | null;
  cover_url?: string;
  races?: ReviewRace[];
}

const input =
  'h-11 w-full min-w-0 rounded-xl border border-outline bg-lowest px-3 text-sm text-fg outline-none placeholder:text-muted focus:border-primary';

const pad = (n: number) => String(n).padStart(2, '0');

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="font-mono text-xs tracking-wider text-muted uppercase">{label}</span>
      {children}
    </label>
  );
}

export function CoverField({ current }: { current?: string }) {
  return (
    <div className="space-y-2">
      {current ? (
        // eslint-disable-next-line @next/next/no-img-element -- vista previa interna, sin optimizador
        <img src={current} alt="Banner actual" className="aspect-[16/7] w-full rounded-xl border border-outline object-cover" />
      ) : null}
      <Field label={current ? 'Cambiar banner' : 'Banner del evento (opcional)'}>
        <input
          name="cover"
          type="file"
          accept="image/webp,image/jpeg,image/png"
          className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border file:border-outline file:bg-elevated file:px-4 file:py-2 file:text-fg"
        />
      </Field>
      <p className="text-xs text-muted">Horizontal (ideal 1200×525), JPG, PNG o WebP, máximo 1 MB. Usa solo imágenes que tengas permiso de publicar.</p>
    </div>
  );
}

/** Editor del candidato: lo que se ve aquí es exactamente lo que se publica. */
export function EditForm({ token, payload: p, isUpdate }: { token: string; payload: EditablePayload; isUpdate: boolean }) {
  const when = p.starts_at && !Number.isNaN(Date.parse(p.starts_at)) ? caracasParts(p.starts_at) : null;
  const date = when ? `${when.year}-${pad(when.month + 1)}-${pad(when.day)}` : '';
  const time = when ? `${pad(when.hours)}:${pad(when.minutes)}` : '';
  const races = p.races ?? [];
  const rows = Math.min(MAX_RACES, Math.max(races.length + 2, 3));

  return (
    <form action={decideCandidate} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <Card className="space-y-4 p-5">
        <p className="text-sm text-muted">Compara con la página oficial y corrige lo que esté mal antes de aprobar.</p>
        {isUpdate ? (
          <p className="text-sm text-primary">Este evento ya está publicado: se actualizan nombre, fecha, enlace, modalidades y banner (no el deporte ni el lugar).</p>
        ) : null}
        <Field label="Nombre">
          <input name="title" defaultValue={p.title ?? ''} required className={input} />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Deporte">
            <select name="sport" defaultValue={p.sport_guess ?? 'otros'} className={input}>
              {SPORT_LIST.filter((s) => s.slug !== 'run-clubs').map((s) => (
                <option key={s.slug} value={s.slug}>{s.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Fecha">
            <input name="date" type="date" defaultValue={date} required className={input} />
          </Field>
          <Field label="Hora">
            <input name="time" type="time" defaultValue={time} className={input} />
          </Field>
        </div>
        <Field label="Lugar de salida">
          <input name="venue_name" defaultValue={p.venue_name ?? ''} className={input} />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Ciudad">
            <input name="city" defaultValue={p.city ?? ''} className={input} />
          </Field>
          <Field label="Estado">
            <select name="state" defaultValue={p.state ?? ''} className={input}>
              <option value="">Sin estado</option>
              {VENEZUELA_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Enlace de inscripción">
          <input name="registration_url" type="url" defaultValue={p.registration_url ?? ''} className={input} />
        </Field>

        <fieldset className="space-y-2">
          <legend className="font-mono text-xs tracking-wider text-muted uppercase">Modalidades</legend>
          <p className="text-xs text-muted">Nombre · kilómetros · precio en USD (o «gratis»). Deja el nombre vacío para quitar una fila.</p>
          {Array.from({ length: rows }, (_, i) => {
            const r = races[i];
            return (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_4.5rem_5.5rem] gap-2">
                <input name={`race_label_${i}`} aria-label={`Modalidad ${i + 1}: nombre`} defaultValue={r?.label ?? ''} placeholder="Carrera 5K" className={input} />
                <input name={`race_km_${i}`} aria-label={`Modalidad ${i + 1}: kilómetros`} defaultValue={r?.distance_km ?? ''} placeholder="km" inputMode="decimal" className={input} />
                <input name={`race_price_${i}`} aria-label={`Modalidad ${i + 1}: precio`} defaultValue={r?.is_free ? 'gratis' : (r?.price_usd ?? '')} placeholder="USD" className={input} />
              </div>
            );
          })}
        </fieldset>

        <CoverField current={p.cover_url} />
      </Card>

      <div className="flex flex-wrap gap-3">
        <button type="submit" name="decision" value="approve" className={buttonClasses('primary', 'lg')}>
          {isUpdate ? 'Aprobar y actualizar' : 'Aprobar y publicar'}
        </button>
        <button type="submit" name="decision" value="save" className={buttonClasses('surface', 'lg')}>
          Guardar sin publicar
        </button>
        <button type="submit" name="decision" value="reject" formNoValidate className={buttonClasses('outline', 'lg')}>
          Rechazar
        </button>
        <p className="w-full text-sm text-muted">Al aprobar, el evento aparece en la landing y en la app.</p>
      </div>
    </form>
  );
}
