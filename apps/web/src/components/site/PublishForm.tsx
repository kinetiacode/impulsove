'use client';

import { caracasToday, CITIES_BY_STATE, FREE_PRICE, OTHER_SPORT, SPORT_LIST, VENEZUELA_STATES, WEEKDAYS, type VenezuelaState } from '@impulsove/shared';
import { CheckCircle2, Send } from 'lucide-react';
import Link from 'next/link';
import { useActionState, useState, type ReactNode } from 'react';
import { publishEvent } from '@/app/actions';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import { IDLE } from '@/lib/form-state';

const input =
  'h-12 w-full min-w-0 max-w-full rounded-xl border border-outline bg-lowest px-4 text-sm text-fg placeholder:text-muted outline-none transition-colors focus:border-primary ' +
  // iOS Safari da a fecha y hora un ancho propio que ignora w-full: sin la apariencia nativa respetan la columna.
  '[&[type=date]]:appearance-none [&[type=time]]:appearance-none [&::-webkit-date-and-time-value]:text-left';

function Field({ label, name, error, children, className }: { label: string; name: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('min-w-0 space-y-1.5', className)}>
      <label htmlFor={`pub-${name}`} className="font-display text-xs font-bold tracking-wide text-muted uppercase">
        {label}
      </label>
      {children}
      {error ? <p className="text-sm text-error">{error}</p> : null}
    </div>
  );
}

/** Opción del selector para escribir una ciudad que no está en la lista. */
const OTHER_CITY = '__otra__';

/** "Publica tu evento o Run Club gratis" → tabla `submissions` (revisión humana antes de publicar). */
export function PublishForm() {
  const [state, action, pending] = useActionState(publishEvent, IDLE);
  const [kind, setKind] = useState<'new_event' | 'new_club'>('new_event');
  // Vacío a propósito: el deporte clasifica el evento en la app, así que se elige de forma explícita
  // (con "Running" prellenado, un trail o un ciclismo podía publicarse mal clasificado sin querer).
  const [sport, setSport] = useState<string>('');
  const [region, setRegion] = useState('');
  const [isFree, setIsFree] = useState(false);
  const [price, setPrice] = useState('');
  const [city, setCity] = useState('');
  const [otherCity, setOtherCity] = useState('');
  const cities = region ? CITIES_BY_STATE[region as VenezuelaState] : [];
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
            ['new_event', 'Evento deportivo'],
            ['new_club', 'Run club gratis'],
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

      <Field label={kind === 'new_club' ? 'Nombre del run club' : 'Nombre del evento'} name="title" error={e.title}>
        <input id="pub-title" name="title" defaultValue={v.title} required className={input} placeholder={kind === 'new_club' ? 'Ej.: Pace 0 Run' : 'Ej.: 10K Valencia 2027'} />
      </Field>

      {kind === 'new_event' ? (
        <>
          <Field label="Deporte" name="sport" error={e.sport}>
            <select id="pub-sport" name="sport" value={sport} onChange={(ev) => setSport(ev.target.value)} required className={input}>
              <option value="" disabled>Selecciona el deporte</option>
              {SPORT_LIST.filter((s) => s.slug !== 'run-clubs' && s.slug !== 'otros').map((s) => (
                <option key={s.slug} value={s.slug}>{s.name}</option>
              ))}
              <option value={OTHER_SPORT}>Otro (descríbelo)</option>
            </select>
          </Field>
          {sport === OTHER_SPORT ? (
            <Field label="¿Qué deporte es?" name="otherSport" error={e.otherSport}>
              <input
                id="pub-otherSport"
                name="otherSport"
                defaultValue={v.otherSport}
                required
                maxLength={60}
                autoFocus
                className={input}
                placeholder="Ej.: Yoga, pádel, escalada, patinaje…"
              />
            </Field>
          ) : null}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Fecha" name="date" error={e.date}>
              <input id="pub-date" name="date" defaultValue={v.date} type="date" min={caracasToday()} required className={input} />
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

      {/* Primero el estado: la lista de ciudades depende de él. */}
      <div className="grid grid-cols-2 gap-4">
        <Field label="Estado" name="state" error={e.state}>
          <select
            id="pub-state"
            name="state"
            value={region}
            onChange={(ev) => {
              setRegion(ev.target.value);
              setCity('');
            }}
            required
            className={input}
          >
            <option value="" disabled>Selecciona</option>
            {VENEZUELA_STATES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field label="Ciudad" name="city" error={e.city}>
          <select
            id="pub-city"
            name={city === OTHER_CITY ? undefined : 'city'}
            value={city}
            onChange={(ev) => setCity(ev.target.value)}
            disabled={!region}
            required
            className={cn(input, 'disabled:opacity-50')}
          >
            <option value="" disabled>{region ? 'Selecciona' : 'Elige el estado'}</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
            <option value={OTHER_CITY}>Otra ciudad</option>
          </select>
        </Field>
      </div>
      {city === OTHER_CITY ? (
        <Field label="¿Cuál ciudad?" name="otherCity" error={e.city}>
          <input id="pub-otherCity" name="city" value={otherCity} onChange={(ev) => setOtherCity(ev.target.value)} required maxLength={80} autoFocus className={input} placeholder="Escribe la ciudad o población" />
        </Field>
      ) : null}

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
            <Field label="Distancias (opcional)" name="distances" error={e.distances}>
              <input id="pub-distances" name="distances" defaultValue={v.distances} className={input} placeholder="5K, 10K, 21K" />
            </Field>
            <Field label="Precio en USD (opcional)" name="price" error={e.price}>
              <input
                id="pub-price"
                name="price"
                value={isFree ? '' : price}
                // Solo dígitos y un separador decimal: "gratis" se marca con el check.
                onChange={(ev) => setPrice(ev.target.value.replace(/[^\d.,]/g, ''))}
                disabled={isFree}
                inputMode="decimal"
                className={cn(input, 'disabled:opacity-50')}
                placeholder={isFree ? 'Sin costo' : 'Ej.: 25'}
              />
              <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm font-semibold">
                <input type="checkbox" name="price" value={FREE_PRICE} checked={isFree} onChange={(ev) => setIsFree(ev.target.checked)} className="h-5 w-5 cursor-pointer accent-primary" />
                Es gratis
              </label>
            </Field>
          </div>
          <Field label="Link de inscripción (opcional)" name="registrationUrl" error={e.registrationUrl}>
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

      <div>
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-snug">
          <input
            type="checkbox"
            name="consent"
            value="yes"
            defaultChecked={v.consent === 'yes'}
            required
            aria-invalid={!!e.consent}
            aria-describedby={e.consent ? 'pub-consent-err' : undefined}
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-primary"
          />
          <span className="text-muted">
            Soy {kind === 'new_club' ? 'responsable de este run club' : 'el organizador de este evento'} o tengo su autorización, y acepto que
            Impulso VE publique estos datos y enlace a sus canales oficiales. Podemos corregirlos o retirarlos cuando lo pidas. Más
            información en la{' '}
            <Link href="/privacidad" className="text-primary underline underline-offset-2">Política de Privacidad</Link>.
          </span>
        </label>
        {e.consent ? <p id="pub-consent-err" className="mt-1.5 text-sm text-error">{e.consent}</p> : null}
      </div>

      <Button type="submit" disabled={pending} icon={<Send size={18} aria-hidden />} className="w-full">
        {pending ? 'Enviando…' : kind === 'new_club' ? 'Publicar run club gratis' : 'Publicar evento gratis'}
      </Button>
      {state.status === 'error' ? (
        <p role="alert" className="text-center text-sm text-error">{state.message}</p>
      ) : null}
      <p className="text-center text-xs text-muted">Verificamos cada publicación antes de mostrarla. Publicar es gratis.</p>
    </form>
  );
}
