'use client';

import { EVENT_FORMATS, FORMAT_LABELS, groupedSports, VENEZUELA_STATES, WEEKDAYS, type EventFormat } from '@rutave/shared';
import { CheckCircle2, Send } from 'lucide-react';
import { useActionState, useState, type ReactNode } from 'react';
import { publishEvent } from '@/app/actions';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import { IDLE } from '@/lib/form-state';

const input =
  'h-12 w-full rounded-xl border border-outline bg-lowest px-4 text-sm text-fg placeholder:text-muted outline-none transition-colors focus:border-primary';

function Field({ label, name, error, children, className }: { label: string; name: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={`pub-${name}`} className="font-display text-xs font-bold tracking-wide text-muted uppercase">
        {label}
      </label>
      {children}
      {error ? <p className="text-sm text-error">{error}</p> : null}
    </div>
  );
}

/** "Publica tu evento o Run Club gratis" → tabla `submissions` (revisión humana antes de publicar). */
export function PublishForm() {
  const [state, action, pending] = useActionState(publishEvent, IDLE);
  const [kind, setKind] = useState<'new_event' | 'new_club'>('new_event');
  const [format, setFormat] = useState<EventFormat>('race');
  const e = state.status === 'error' ? (state.fieldErrors ?? {}) : {};
  const v = state.status === 'error' ? (state.values ?? {}) : {};

  if (state.status === 'success') {
    return (
      <div role="status" className="card flex flex-col items-center gap-3 p-10 text-center">
        <CheckCircle2 size={48} className="text-secondary" aria-hidden />
        <p className="font-display text-xl font-bold">{state.message}</p>
        <p className="text-sm text-muted">Te escribimos al contacto que dejaste si necesitamos confirmar algo.</p>
      </div>
    );
  }

  return (
    <form action={action} className="card space-y-5 p-6 sm:p-8" noValidate>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <input type="hidden" name="kind" value={kind} />

      <div role="radiogroup" aria-label="Tipo de publicación" className="grid grid-cols-2 gap-1 rounded-full border border-outline bg-lowest p-1">
        {(
          [
            ['new_event', 'Evento, liga o torneo'],
            ['new_club', 'Grupo o club gratis'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={kind === value}
            onClick={() => setKind(value)}
            className={cn(
              'h-10 rounded-full font-display text-sm font-bold transition-colors',
              kind === value ? (value === 'new_club' ? 'bg-secondary text-on-secondary' : 'bg-primary text-on-primary') : 'text-muted hover:text-fg',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <Field label={kind === 'new_club' ? 'Nombre del grupo o club' : 'Nombre del evento'} name="title" error={e.title}>
        <input id="pub-title" name="title" defaultValue={v.title} required className={input} placeholder={kind === 'new_club' ? 'Ej.: Pace 0 Run o Pichanga de los Martes' : 'Ej.: Copa Fútbol Sala Valencia 2027'} />
      </Field>

      {kind === 'new_club' ? (
        <Field label="Deporte del grupo" name="sport" error={e.sport}>
          <select id="pub-club-sport" name="sport" defaultValue={v.sport ?? 'run-clubs'} className={input}>
            {groupedSports().map((g) => (
                <optgroup key={g.category} label={g.label}>
                  {g.sports.map((sp) => (
                    <option key={sp.slug} value={sp.slug}>{sp.name}</option>
                  ))}
                </optgroup>
              ))}
          </select>
        </Field>
      ) : null}

      {kind === 'new_event' ? (
        <>
          <Field label="Deporte" name="sport" error={e.sport}>
            <select id="pub-sport" name="sport" defaultValue={v.sport ?? 'running'} className={input}>
              {groupedSports().map((g) => (
                <optgroup key={g.category} label={g.label}>
                  {g.sports.filter((sp) => sp.slug !== 'run-clubs').map((sp) => (
                    <option key={sp.slug} value={sp.slug}>{sp.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          <Field label="¿Qué tipo de evento es?" name="format" error={e.format}>
            <select id="pub-format" name="format" value={format} onChange={(ev) => setFormat(ev.target.value as EventFormat)} className={input}>
              {EVENT_FORMATS.map((f) => (
                <option key={f} value={f}>{FORMAT_LABELS[f]}</option>
              ))}
            </select>
          </Field>
          {format === 'match' ? (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Local" name="homeTeam" error={e.homeTeam}>
                <input id="pub-homeTeam" name="homeTeam" defaultValue={v.homeTeam} className={input} placeholder="Leones del Caracas" />
              </Field>
              <Field label="Visitante" name="awayTeam" error={e.awayTeam}>
                <input id="pub-awayTeam" name="awayTeam" defaultValue={v.awayTeam} className={input} placeholder="Tiburones de La Guaira" />
              </Field>
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Fecha" name="date" error={e.date}>
              <input id="pub-date" name="date" defaultValue={v.date} type="date" required className={input} />
            </Field>
            <Field label="Hora (opcional)" name="time" error={e.time}>
              <input id="pub-time" name="time" defaultValue={v.time} type="time" className={input} />
            </Field>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          <Field label="Día" name="dayOfWeek" error={e.dayOfWeek}>
            <select id="pub-dayOfWeek" name="dayOfWeek" defaultValue={v.dayOfWeek ?? '4'} className={input}>
              {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                <option key={d} value={d}>{WEEKDAYS[d]}</option>
              ))}
            </select>
          </Field>
          <Field label="Hora" name="time" error={e.time}>
            <input id="pub-time" name="time" defaultValue={v.time} type="time" required className={input} />
          </Field>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <Field label="Ciudad" name="city" error={e.city}>
          <input id="pub-city" name="city" defaultValue={v.city} required className={input} placeholder="Ej.: Lechería" />
        </Field>
        <Field label="Estado" name="state" error={e.state}>
          <select id="pub-state" name="state" defaultValue={v.state ?? ''} className={input}>
            <option value="">Selecciona</option>
            {VENEZUELA_STATES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </Field>
      </div>

      {kind === 'new_club' ? (
        <Field label="Punto de encuentro" name="meetingPoint" error={e.meetingPoint}>
          <input id="pub-meetingPoint" name="meetingPoint" defaultValue={v.meetingPoint} required className={input} placeholder="Ej.: Plaza Francia, Altamira" />
        </Field>
      ) : (
        <>
          <Field label="Lugar de salida (opcional)" name="venue" error={e.venue}>
            <input id="pub-venue" name="venue" defaultValue={v.venue} className={input} placeholder="Ej.: Av. Río de Janeiro, Las Mercedes" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={format === 'race' ? 'Distancias (opcional)' : format === 'match' ? 'Entradas (opcional)' : 'Categorías (opcional)'} name="distances" error={e.distances}>
              <input id="pub-distances" name="distances" defaultValue={v.distances} className={input} placeholder={format === 'race' ? '5K, 10K, 21K' : format === 'match' ? 'General, Preferencial' : 'Libre masculino, Sub-17'} />
            </Field>
            <Field label="Precio (opcional)" name="price" error={e.price}>
              <input id="pub-price" name="price" defaultValue={v.price} className={input} placeholder="Desde $25" />
            </Field>
          </div>
          <Field label={format === 'match' ? 'Link de entradas (opcional)' : 'Link de inscripción (opcional)'} name="registrationUrl" error={e.registrationUrl}>
            <input id="pub-registrationUrl" name="registrationUrl" defaultValue={v.registrationUrl} type="url" inputMode="url" className={input} placeholder="https://" />
          </Field>
        </>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Instagram (opcional)" name="instagram" error={e.instagram}>
          <input id="pub-instagram" name="instagram" defaultValue={v.instagram} className={input} placeholder="@tuevento" autoCapitalize="none" />
        </Field>
        <Field label="Tu contacto" name="contact" error={e.contact}>
          <input id="pub-contact" name="contact" defaultValue={v.contact} required className={input} placeholder="Correo o WhatsApp" />
        </Field>
      </div>

      <Button type="submit" disabled={pending} icon={<Send size={18} aria-hidden />} className="w-full">
        {pending ? 'Enviando…' : kind === 'new_club' ? 'Publicar grupo gratis' : 'Publicar evento gratis'}
      </Button>
      {state.status === 'error' ? (
        <p role="alert" className="text-center text-sm text-error">{state.message}</p>
      ) : null}
      <p className="text-center text-xs text-muted">Verificamos cada publicación antes de mostrarla. Publicar es gratis.</p>
    </form>
  );
}
