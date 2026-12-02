import {
  clubSubmissionSchema,
  ERROR_REPORT_REASONS,
  errorReportSchema,
  EVENT_FORMATS,
  eventSubmissionSchema,
  FORMAT_LABELS,
  WEEKDAYS,
  type EventFormat,
  type SportSlug,
} from '@rutave/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { CheckCircle2, Send } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToast } from '@/components/feedback/Toast';
import { SportPicker } from '@/components/events/SportPicker';
import { Button, Chip, Text } from '@/components/ui';
import { data } from '@/data';
import { haptics } from '@/lib/haptics';
import { usePreferences } from '@/state/preferences';
import { useTheme } from '@/theme';

type Mode = 'error_report' | 'new_event' | 'new_club';

const TITLES: Record<Mode, { title: string; body: string }> = {
  error_report: { title: 'Reportar un error', body: 'Cuéntanos qué está mal y lo corregimos con el organizador.' },
  new_event: { title: 'Sugerir un evento', body: 'Lo verificamos con el organizador y lo publicamos gratis.' },
  new_club: { title: 'Agregar un grupo o club', body: 'Los grupos y clubes gratuitos (run clubs, pichangas, cancha libre…) se publican sin costo.' },
};

/** "DD/MM/AAAA" → "AAAA-MM-DD" (lo que valida el esquema compartido). */
function toIsoDate(input: string): string {
  const m = input.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  return m ? `${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}` : input.trim();
}

export default function SubmissionScreen() {
  const params = useLocalSearchParams<{ type?: string; editionId?: string; sessionId?: string; title?: string }>();
  const initial: Mode = params.type === 'new_club' || params.type === 'error_report' ? params.type : 'new_event';
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { cityLabel } = usePreferences();
  const [mode, setMode] = useState<Mode>(initial);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Campos
  const [reason, setReason] = useState<string>('date');
  const [message, setMessage] = useState('');
  const [title, setTitle] = useState('');
  const [sport, setSport] = useState<SportSlug>('running');
  const [groupSport, setGroupSport] = useState<SportSlug>('run-clubs');
  const [format, setFormat] = useState<EventFormat>('race');
  const [homeTeam, setHomeTeam] = useState('');
  const [awayTeam, setAwayTeam] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [city, setCity] = useState(cityLabel === 'Todo el país' ? '' : cityLabel);
  const [venue, setVenue] = useState('');
  const [link, setLink] = useState('');
  const [instagram, setInstagram] = useState('');
  const [day, setDay] = useState(4);
  const [contact, setContact] = useState('');

  const issues = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) => {
    const out: Record<string, string> = {};
    result.error?.issues.forEach((i) => {
      const k = String(i.path[0] ?? 'form');
      out[k] ??= i.message;
    });
    return out;
  };

  async function submit() {
    let payload: Record<string, unknown>;
    if (mode === 'error_report') {
      const r = errorReportSchema.safeParse({ reason, message, editionId: params.editionId, sessionId: params.sessionId, contact });
      if (!r.success) return setErrors(issues(r));
      payload = { reason: r.data.reason, message: r.data.message, editionTitle: params.title ?? null };
    } else if (mode === 'new_event') {
      const r = eventSubmissionSchema.safeParse({ kind: 'new_event', title, sport, format, homeTeam, awayTeam, date: toIsoDate(date), time, city, venue, registrationUrl: link, instagram });
      if (!r.success) return setErrors(issues(r));
      payload = { ...r.data };
    } else {
      const r = clubSubmissionSchema.safeParse({ kind: 'new_club', title, sport: groupSport, dayOfWeek: day, time, city, meetingPoint: venue, instagram });
      if (!r.success) return setErrors(issues(r));
      payload = { ...r.data };
    }

    setErrors({});
    setBusy(true);
    try {
      await data.submit({
        type: mode,
        payload: JSON.parse(JSON.stringify(payload)),
        editionId: mode === 'error_report' ? params.editionId ?? null : null,
        sessionId: mode === 'error_report' ? params.sessionId ?? null : null,
        contact: contact.trim() || null,
      });
      haptics.success();
      setDone(true);
    } catch {
      toast('No se pudo enviar. Revisa tu conexión e inténtalo de nuevo', 'error');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <View style={[styles.done, { paddingBottom: insets.bottom + 24 }]}>
        <Animated.View entering={ZoomIn.springify().damping(14)}>
          <CheckCircle2 size={64} color={theme.colors.secondary} strokeWidth={1.75} />
        </Animated.View>
        <Text variant="headlineMd" align="center">¡Gracias! Lo recibimos</Text>
        <Text variant="bodyMd" tone="muted" align="center" style={{ maxWidth: 300 }}>
          {mode === 'error_report' ? 'Revisaremos la información con el organizador.' : 'Lo verificamos y, si todo está bien, aparecerá en RutaVE.'}
        </Text>
        <Button label="Listo" onPress={() => router.back()} style={{ marginTop: 16, alignSelf: 'stretch' }} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32, gap: 18 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 4 }}>
          <Text variant="headlineMd">{TITLES[mode].title}</Text>
          <Text variant="bodyMd" tone="muted">{params.title && mode === 'error_report' ? `Sobre: ${params.title}` : TITLES[mode].body}</Text>
        </View>

        {initial !== 'error_report' ? (
          <View style={styles.wrap}>
            <Chip size="sm" label="Evento" selected={mode === 'new_event'} onPress={() => setMode('new_event')} />
            <Chip size="sm" label="Grupo o club" selected={mode === 'new_club'} accent={theme.colors.secondary} onAccent={theme.colors.onSecondary} onPress={() => setMode('new_club')} />
          </View>
        ) : null}

        {mode === 'error_report' ? (
          <>
            <Field label="¿Qué está mal?">
              <View style={styles.wrap}>
                {ERROR_REPORT_REASONS.map((r) => (
                  <Chip key={r.value} size="sm" label={r.label} selected={reason === r.value} onPress={() => setReason(r.value)} />
                ))}
              </View>
            </Field>
            <Field label="Detalle" error={errors.message}>
              <Input value={message} onChangeText={setMessage} placeholder="Ej.: la hora de salida cambió a 6:30 a.m." multiline />
            </Field>
          </>
        ) : (
          <>
            <Field label={mode === 'new_club' ? 'Nombre del grupo o club' : 'Nombre del evento'} error={errors.title}>
              <Input value={title} onChangeText={setTitle} placeholder={mode === 'new_club' ? 'Ej.: Pace 0 Run o Pichanga de los Martes' : 'Ej.: Copa Fútbol Sala Valencia 2027'} />
            </Field>
            {mode === 'new_event' ? (
              <>
                <Field label="Deporte">
                  <SportPicker exclude={['run-clubs']} selected={[sport]} onToggle={setSport} />
                </Field>
                <Field label="¿Qué tipo de evento es?">
                  <View style={styles.wrap}>
                    {EVENT_FORMATS.map((f) => (
                      <Chip key={f} size="sm" label={FORMAT_LABELS[f]} selected={format === f} onPress={() => setFormat(f)} />
                    ))}
                  </View>
                </Field>
                {format === 'match' ? (
                  <View style={styles.cols}>
                    <Field label="Local" error={errors.homeTeam} style={{ flex: 1 }}>
                      <Input value={homeTeam} onChangeText={setHomeTeam} placeholder="Leones del Caracas" />
                    </Field>
                    <Field label="Visitante" error={errors.awayTeam} style={{ flex: 1 }}>
                      <Input value={awayTeam} onChangeText={setAwayTeam} placeholder="Tiburones de La Guaira" />
                    </Field>
                  </View>
                ) : null}
                <View style={styles.cols}>
                  <Field label="Fecha" error={errors.date} style={{ flex: 1.4 }}>
                    <Input value={date} onChangeText={setDate} placeholder="DD/MM/AAAA" keyboardType="numbers-and-punctuation" maxLength={10} />
                  </Field>
                  <Field label="Hora (opcional)" error={errors.time} style={{ flex: 1 }}>
                    <Input value={time} onChangeText={setTime} placeholder="06:00" keyboardType="numbers-and-punctuation" maxLength={5} />
                  </Field>
                </View>
              </>
            ) : (
              <>
                <Field label="Deporte del grupo">
                  <SportPicker selected={[groupSport]} onToggle={setGroupSport} />
                </Field>
                <Field label="Día">
                  <View style={styles.wrap}>
                    {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                      <Chip key={d} size="sm" label={WEEKDAYS[d]!} selected={day === d} accent={theme.colors.secondary} onAccent={theme.colors.onSecondary} onPress={() => setDay(d)} />
                    ))}
                  </View>
                </Field>
                <Field label="Hora" error={errors.time}>
                  <Input value={time} onChangeText={setTime} placeholder="18:30" keyboardType="numbers-and-punctuation" maxLength={5} />
                </Field>
              </>
            )}
            <Field label="Ciudad" error={errors.city}>
              <Input value={city} onChangeText={setCity} placeholder="Ej.: Caracas" />
            </Field>
            <Field label={mode === 'new_club' ? 'Punto de encuentro' : format === 'race' ? 'Lugar de salida (opcional)' : 'Estadio o sede (opcional)'} error={errors.meetingPoint ?? errors.venue}>
              <Input value={venue} onChangeText={setVenue} placeholder={mode === 'new_club' ? 'Ej.: Plaza Francia, Altamira' : 'Ej.: Av. Río de Janeiro'} />
            </Field>
            {mode === 'new_event' ? (
              <Field label={format === 'match' ? 'Link de entradas (opcional)' : 'Link de inscripción (opcional)'} error={errors.registrationUrl}>
                <Input value={link} onChangeText={setLink} placeholder="https://" autoCapitalize="none" keyboardType="url" />
              </Field>
            ) : null}
            <Field label="Instagram (opcional)" error={errors.instagram}>
              <Input value={instagram} onChangeText={setInstagram} placeholder="@usuario" autoCapitalize="none" />
            </Field>
          </>
        )}

        <Field label="Tu contacto (opcional)" hint="Correo o WhatsApp por si necesitamos confirmar algo.">
          <Input value={contact} onChangeText={setContact} placeholder="correo o +58…" autoCapitalize="none" />
        </Field>

        <Button label="Enviar" icon={Send} onPress={submit} loading={busy} fullWidth />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, hint, error, style, children }: { label: string; hint?: string; error?: string; style?: object; children: React.ReactNode }) {
  return (
    <View style={[{ gap: 8 }, style]}>
      <Text variant="labelMd" tone="muted">{label}</Text>
      {children}
      {error ? <Text variant="bodySm" tone="error" accessibilityLiveRegion="polite">{error}</Text> : hint ? <Text variant="bodySm" tone="muted">{hint}</Text> : null}
    </View>
  );
}

function Input(props: TextInputProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={theme.colors.onSurfaceMuted}
      {...props}
      onFocus={(e) => {
        setFocused(true);
        props.onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        props.onBlur?.(e);
      }}
      style={[
        styles.input,
        {
          color: theme.colors.onSurface,
          backgroundColor: theme.colors.surfaceLowest,
          borderColor: focused ? theme.colors.primary : theme.colors.outline,
          fontFamily: 'InstrumentSans_400Regular',
        },
        props.multiline && { minHeight: 110, textAlignVertical: 'top', paddingTop: 12 },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cols: { flexDirection: 'row', gap: 12 },
  input: { minHeight: 48, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, fontSize: 15 },
  done: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 },
});
