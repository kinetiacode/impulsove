import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { buildAppShareMessage, getSport, KINETIA_URL } from '@impulsove/shared';
import * as Application from 'expo-application';
import { router } from 'expo-router';
import {
  Activity,
  ArrowUpRight,
  Bell,
  ChevronRight,
  FileText,
  MapPin,
  MessageSquarePlus,
  Palette,
  Share2,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react-native';
import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, Share, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlaceSheet } from '@/components/events/PlaceSheet';
import { SportsSheet } from '@/components/events/SportsSheet';
import { useToast } from '@/components/feedback/Toast';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { TAB_BAR_HEIGHT } from '@/components/layout/TabBar';
import { AmbientGlow, PressableScale, Surface, Text } from '@/components/ui';
import { openInAppBrowser } from '@/lib/actions';
import { env, privacyUrl, publishUrl } from '@/lib/env';
import { enablePush, syncPushPreferences } from '@/lib/push';
import { usePreferences } from '@/state/preferences';
import { useTheme, useThemePreference, type ThemePreference } from '@/theme';

export default function SettingsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { prefs, update, placeLabel } = usePreferences();
  const { preference, setPreference } = useThemePreference();
  const cityRef = useRef<BottomSheetModal>(null);
  const sportsRef = useRef<BottomSheetModal>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const sportsLabel = prefs.sports.length ? prefs.sports.map((s) => getSport(s).name).join(', ') : 'Todos los deportes';

  async function togglePush(next: boolean) {
    if (!next) {
      update({ pushEnabled: false });
      syncPushPreferences(false, prefs.states, prefs.sports);
      toast('Alertas desactivadas', 'info');
      return;
    }
    setPushBusy(true);
    const result = await enablePush(prefs.states, prefs.sports);
    setPushBusy(false);
    if (result === 'enabled') {
      update({ pushEnabled: true });
      toast('Alertas activadas para tus estados y deportes');
    } else if (result === 'denied') toast('Activa las notificaciones de Impulso VE en los ajustes del teléfono', 'info');
    else if (result === 'unsupported') toast('Las alertas estarán disponibles en la versión de tienda', 'info');
    else toast('No pudimos activar las alertas. Inténtalo de nuevo', 'error');
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24, gap: 24 }} showsVerticalScrollIndicator={false}>
        <ScreenHeader eyebrow="PREFERENCIAS" title="Ajustes" />

        <Group title="Alertas y preferencias">
          <Row icon={Bell} label="Notificaciones push" hint="Aperturas de inscripción y recordatorios">
            <Switch
              value={prefs.pushEnabled}
              onValueChange={togglePush}
              disabled={pushBusy}
              trackColor={{ true: theme.colors.primary, false: theme.colors.outlineStrong }}
              thumbColor="#F5F6F7"
              accessibilityLabel="Notificaciones push"
            />
          </Row>
          <Row icon={MapPin} label="Dónde ver eventos" hint={placeLabel} onPress={() => cityRef.current?.present()} />
          <Row icon={Activity} label="Mis deportes" hint={sportsLabel} onPress={() => sportsRef.current?.present()} />
          <View style={styles.rowPad}>
            <View style={styles.rowHead}>
              <Palette size={20} color={theme.colors.primary} strokeWidth={2.25} />
              <Text variant="titleMd">Tema</Text>
            </View>
            <View style={[styles.segment, { backgroundColor: theme.colors.surfaceLowest, borderColor: theme.colors.outline }]}>
              {(
                [
                  ['dark', 'Oscuro'],
                  ['light', 'Claro'],
                  ['system', 'Sistema'],
                ] as [ThemePreference, string][]
              ).map(([value, label]) => {
                const active = preference === value;
                return (
                  <PressableScale
                    key={value}
                    onPress={() => setPreference(value)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    style={[styles.segmentItem, active && { backgroundColor: theme.colors.primary }]}
                  >
                    <Text variant="labelLg" color={active ? theme.colors.onPrimary : theme.colors.onSurface}>{label}</Text>
                  </PressableScale>
                );
              })}
            </View>
          </View>
        </Group>

        <Group title="Comunidad">
          <Row
            icon={MessageSquarePlus}
            label="Sugerir un evento o run club"
            hint="Lo revisamos y lo publicamos gratis"
            onPress={() => router.push({ pathname: '/reportar', params: { type: 'new_event' } })}
          />
          <Row icon={ArrowUpRight} label="¿Organizas eventos?" hint="Publica tu evento gratis desde la web" onPress={() => openInAppBrowser(publishUrl)} />
          <Row
            icon={Share2}
            label="Compartir la app con un amigo"
            onPress={() => Share.share({ message: buildAppShareMessage(env.webUrl) }).catch(() => undefined)}
          />
        </Group>

        <Group title="Legal">
          <Row icon={ShieldCheck} label="Política de Privacidad" onPress={() => openInAppBrowser(privacyUrl)} />
          <Row icon={FileText} label="Datos que guarda la app" hint="Favoritos y preferencias solo en este teléfono" />
        </Group>

        {/* Sello Kinetia */}
        <PressableScale onPress={() => openInAppBrowser(KINETIA_URL)} style={{ paddingHorizontal: 16 }} accessibilityRole="link" accessibilityLabel="Conoce Kinetia, creadores de Impulso VE">
          <Surface level="elevated" style={styles.kinetia}>
            <AmbientGlow intensity={0.2} cx={0.85} cy={0.1} bleed={0} />
            <Text variant="labelSm" tone="muted">Diseñado y desarrollado por</Text>
            <Text variant="displayMd" style={{ letterSpacing: 4 }}>KINETIA</Text>
            <Text variant="bodyMd" tone="muted">Creamos aplicaciones móviles y software a medida.</Text>
            <View style={styles.kinetiaCta}>
              <Text variant="labelLg" tone="primary">Conoce Kinetia</Text>
              <ArrowUpRight size={16} color={theme.colors.primary} strokeWidth={2.5} />
            </View>
          </Surface>
        </PressableScale>

        <Text variant="monoSm" tone="muted" align="center">
          Impulso VE v{Application.nativeApplicationVersion ?? '0.1.0'}
        </Text>
      </ScrollView>

      <PlaceSheet sheetRef={cityRef} />
      <SportsSheet sheetRef={sportsRef} />
    </View>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ paddingHorizontal: 16, gap: 8 }}>
      <Text variant="labelSm" tone="muted" style={{ paddingHorizontal: 4 }}>{title}</Text>
      <Surface>{children}</Surface>
    </View>
  );
}

function Row({ icon: Icon, label, hint, onPress, children }: { icon: LucideIcon; label: string; hint?: string; onPress?: () => void; children?: ReactNode }) {
  const theme = useTheme();
  const content = (
    <View style={[styles.row, { borderBottomColor: theme.colors.outline }]}>
      <Icon size={20} color={theme.colors.primary} strokeWidth={2.25} />
      <View style={{ flex: 1 }}>
        <Text variant="titleMd">{label}</Text>
        {hint ? <Text variant="bodySm" tone="muted" numberOfLines={1}>{hint}</Text> : null}
      </View>
      {children ?? (onPress ? <ChevronRight size={18} color={theme.colors.onSurfaceMuted} /> : null)}
    </View>
  );
  return onPress ? (
    <PressableScale onPress={onPress} scaleTo={0.99} accessibilityRole="button" accessibilityLabel={hint ? `${label}: ${hint}` : label}>
      {content}
    </PressableScale>
  ) : (
    content
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, minHeight: 60 },
  rowPad: { padding: 16, gap: 12 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  segment: { flexDirection: 'row', padding: 4, borderRadius: 14, borderWidth: 1 },
  segmentItem: { flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  kinetia: { padding: 20, gap: 4 },
  kinetiaCta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
});
