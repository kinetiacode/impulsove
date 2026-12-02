'use client';

import { FEATURED_CITIES } from '@impulsove/shared';
import { Apple, CheckCircle2, Smartphone } from 'lucide-react';
import { useActionState, useState } from 'react';
import { joinWaitlist } from '@/app/actions';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import { IDLE } from '@/lib/form-state';

/** Lista de espera con la pregunta obligatoria "¿Usas iPhone o Android?" (decide la inversión iOS). */
export function WaitlistForm({ compact = false }: { compact?: boolean }) {
  const [state, action, pending] = useActionState(joinWaitlist, IDLE);
  const [os, setOs] = useState<'ios' | 'android' | null>(null);
  const [interest, setInterest] = useState<'beta' | 'launch'>('beta');
  const errors = state.status === 'error' ? (state.fieldErrors ?? {}) : {};
  const v = state.status === 'error' ? (state.values ?? {}) : {};

  const done = state.status === 'success';

  // El mensaje de confirmación se superpone al formulario (que se queda invisible): así el bloque
  // conserva su alto y el resto del hero no se corre ni choca con la tarjeta "Próxima salida".
  return (
    <div className="relative">
    <form action={action} className={cn('space-y-3', compact && 'max-w-md', done && 'invisible')} inert={done} noValidate>
      {/* Honeypot: invisible para personas, tentador para bots */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <div className="space-y-1 px-1">
        <p className="font-display text-base font-extrabold">
          <span className="mr-2 rounded-md bg-primary px-1.5 py-0.5 align-middle font-mono text-[11px] font-semibold tracking-widest text-on-primary">BETA</span>
          La app todavía no está en las tiendas
        </p>
        <p className="text-sm text-muted">Inscríbete y elige: probarla antes que todos, o recibir un solo aviso el día del lanzamiento.</p>
      </div>

      <fieldset>
        <legend className="sr-only">¿Qué quieres?</legend>
        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
          {(
            [
              ['beta', 'Quiero probar la beta', 'Te enviamos la invitación'],
              ['launch', 'Avísenme al lanzar', 'Un correo cuando salga'],
            ] as const
          ).map(([value, title, hint]) => (
            <label
              key={value}
              className={cn(
                'cursor-pointer rounded-2xl border px-4 py-3 text-left transition-colors has-focus-visible:border-primary',
                interest === value ? 'border-primary bg-primary/10' : 'border-outline bg-surface hover:border-outline-strong',
              )}
            >
              <input type="radio" name="interest" value={value} className="sr-only" checked={interest === value} onChange={() => setInterest(value)} />
              <span className="block font-display text-sm font-bold">{title}</span>
              <span className="block text-xs text-muted">{hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="wl-email" className="sr-only">Tu correo electrónico</label>
        <input
          id="wl-email"
          name="email"
          defaultValue={v.email}
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="Tu correo electrónico"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? 'wl-email-err' : undefined}
          className="h-[54px] w-full rounded-full border border-outline bg-surface px-5 text-base text-fg placeholder:text-muted outline-none transition-colors focus:border-primary"
        />
        {errors.email ? <p id="wl-email-err" className="mt-1.5 px-5 text-sm text-error">{errors.email}</p> : null}
      </div>

      <fieldset>
        <legend className="mb-2 px-1 font-display text-sm font-bold">¿Qué teléfono usas?</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['android', 'Android', Smartphone],
              ['ios', 'iPhone / iOS', Apple],
            ] as const
          ).map(([value, label, Icon]) => (
            <label
              key={value}
              className={cn(
                'flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border font-display text-sm font-bold transition-colors',
                os === value ? 'border-primary bg-primary text-on-primary' : 'border-outline bg-surface hover:border-outline-strong',
              )}
            >
              <input type="radio" name="deviceOs" value={value} required className="sr-only" checked={os === value} onChange={() => setOs(value)} />
              <Icon size={16} aria-hidden />
              {label}
            </label>
          ))}
        </div>
        {errors.deviceOs ? <p className="mt-1.5 px-1 text-sm text-error">{errors.deviceOs}</p> : null}
      </fieldset>

      {!compact ? (
        <div>
          <label htmlFor="wl-city" className="sr-only">Tu ciudad (opcional)</label>
          <select
            id="wl-city"
            name="city"
            defaultValue={v.city ?? ""}
            className="h-12 w-full rounded-full border border-outline bg-surface px-5 text-sm text-fg outline-none focus:border-primary"
          >
            <option value="">Tu ciudad (opcional)</option>
            {FEATURED_CITIES.map((c) => (
              <option key={c.slug} value={c.name}>{c.name}</option>
            ))}
            <option value="Otra">Otra ciudad</option>
          </select>
        </div>
      ) : null}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? 'Enviando…' : interest === 'beta' ? 'Inscribirme en la beta' : 'Avisarme al lanzar'}
      </Button>
      {state.status === 'error' && !Object.keys(errors).length ? (
        <p role="alert" className="text-center text-sm text-error">{state.message}</p>
      ) : null}
      <p className="text-center text-xs text-muted">Sin spam. Solo te escribimos sobre la beta y el lanzamiento.</p>
    </form>
    {state.status === 'success' ? (
      <div className={cn('absolute inset-0 flex items-center', compact && 'max-w-md')}>
        <div role="status" className="card flex w-full items-center gap-3 p-5 text-left">
          <CheckCircle2 className="shrink-0 text-secondary" size={28} aria-hidden />
          <div>
            <p className="font-display font-bold">{state.message}</p>
            <p className="text-sm text-muted">Mientras tanto, comparte Impulso VE con tu grupo deportivo.</p>
          </div>
        </div>
      </div>
    ) : null}
    </div>
  );
}
