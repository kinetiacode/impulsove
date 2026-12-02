import {
  aboutTitle,
  formatLongDate,
  infoDateLabel,
  normalizeFormat,
  priceFootnote,
  racesSectionTitle,
  venueLabel,
  formatTime,
  formatVerified,
  getCountdown,
  getSport,
  racePriceLabel,
  SURFACE_LABELS,
  type EditionCardRow,
  type SurfaceType,
} from '@rutave/shared';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AtSign,
  BadgeCheck,
  Ban,
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ExternalLink,
  Flag,
  MapPin,
  Navigation,
  SearchX,
  Share2,
  Trophy,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SaveButton } from '@/components/events/SaveButton';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/Toast';
import { MiniMap } from '@/components/map/MiniMap';
import {
  AmbientGlow,
  Badge,
  Button,
  CountdownBadge,
  CountdownDisplay,
  EmptyState,
  FeaturedBadge,
  FreeBadge,
  Glass,
  IconButton,
  PressableScale,
  Skeleton,
  SkeletonGroup,
  SportBadge,
  SportCover,
  Surface,
  Text,
  withAlpha,
} from '@/components/ui';
import { useEdition } from '@/data';
import {
  addEditionToCalendar,
  openDirections,
  openInstagram,
  openRegistration,
  registrationTarget,
  shareEditionWhatsApp,
} from '@/lib/actions';
import { useFavorites } from '@/state/favorites';
import { useTheme } from '@/theme';

const BANNER_HEIGHT = 340;

export default function EditionScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { snapshots } = useFavorites();
  const fallback = Object.values(snapshots).find((e) => e.slug === slug) ?? null;
  const query = useEdition(slug, fallback);

  if (query.data) return <EditionDetail edition={query.data} />;
  if (query.isError && query.error.message === 'not-found') return <NotFound />;
  if (query.isError) return <Shell><ErrorState error={query.error} onRetry={() => query.refetch()} /></Shell>;
  return <DetailSkeleton />;
}

function EditionDetail({ edition: e }: { edition: EditionCardRow }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const toast = useToast();
  const [calendarBusy, setCalendarBusy] = useState(false);
  const sport = getSport(e.sport_slug);
  const countdown = getCountdown(e.starts_at);
  const format = normalizeFormat(e.format);
  const isVersus = format === 'match' && !!e.home_team && !!e.away_team;
  const target = registrationTarget(e);
  const cancelled = e.status === 'cancelled';
  const place = { lat: e.lat, lng: e.lng, query: [e.venue_address ?? e.venue_name, e.city, 'Venezuela'].filter(Boolean).join(', ') };
  const ids = { editionId: e.id, organizerId: e.organizer_id };

  // Header que pasa de transparente a vidrio al hacer scroll.
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((ev) => {
    scrollY.value = ev.contentOffset.y;
  });
  const headerBg = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.value, [BANNER_HEIGHT - 160, BANNER_HEIGHT - 80], [0, 1], 'clamp') }));
  const bannerParallax = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(scrollY.value, [-200, 0, BANNER_HEIGHT], [-100, 0, BANNER_HEIGHT * 0.4]) },
      { scale: interpolate(scrollY.value, [-200, 0], [1.4, 1], 'clamp') },
    ],
  }));

  async function addToCalendar() {
    setCalendarBusy(true);
    const result = await addEditionToCalendar(e);
    setCalendarBusy(false);
    if (result === 'saved') toast('Agendado con recordatorios 48 h y 12 h antes');
    else if (result === 'denied') toast('Activa el permiso de calendario en los ajustes del teléfono', 'info');
    else if (result === 'unavailable') toast('No encontramos un calendario editable en este teléfono', 'error');
    else if (result === 'error') toast('No se pudo agendar. Inténtalo de nuevo', 'error');
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: insets.bottom + 120 }} showsVerticalScrollIndicator={false}>
        {/* Banner inmersivo con scrim */}
        <Animated.View style={[{ height: BANNER_HEIGHT }, bannerParallax]}>
          <SportCover sportSlug={e.sport_slug} seed={e.slug} imageUrl={e.cover_image_url} scrim="strong" style={StyleSheet.absoluteFill} />
        </Animated.View>

        <View style={[styles.content, { marginTop: -120 }]}>
          <AmbientGlow color={sport.color} intensity={0.16} cy={0} />
          <View style={styles.badges}>
            <SportBadge slug={e.sport_slug} appearance="solid" />
            {e.surface_type ? <Badge label={SURFACE_LABELS[e.surface_type as SurfaceType] ?? e.surface_type} color="#F5F6F7" appearance="glass" /> : null}
            {e.is_featured ? <FeaturedBadge /> : null}
            {e.is_free ? <FreeBadge /> : null}
            {e.round_label ? <Badge label={e.round_label} color={sport.color} mono /> : null}
          </View>
          {isVersus ? (
            <VersusHeader title={e.title} home={e.home_team!} away={e.away_team!} color={sport.color} />
          ) : (
            <Text variant="displayMd" accessibilityRole="header">
              {e.title}
            </Text>
          )}

          {cancelled ? (
            <Surface style={styles.alert} accentBorder={withAlpha(theme.colors.error, 0.5)}>
              <Ban size={20} color={theme.colors.error} strokeWidth={2.25} />
              <Text variant="bodyMd" style={{ flex: 1 }}>
                El organizador canceló esta edición. Te recomendamos confirmar en sus canales oficiales.
              </Text>
            </Surface>
          ) : (
            <Surface level="elevated" style={styles.countdown}>
              <AmbientGlow intensity={0.18} cx={0.1} cy={0} bleed={0} />
              <CountdownBadge label={countdown.label} />
              <CountdownDisplay startsAt={e.starts_at} showSeconds />
            </Surface>
          )}

          {/* Distancias, categorías o entradas según el formato */}
          {e.races.length > 0 ? (
            <View style={{ gap: 10 }}>
              <SectionTitle index="01" title={racesSectionTitle(format)} />
              <View style={styles.races}>
                {e.races.map((r) => (
                  <Surface key={r.id} style={[styles.race, { minWidth: (width - 32 - 20) / 3 }]}>
                    {format === 'race' ? (
                      <Text variant="monoLg" style={{ fontSize: 22, lineHeight: 26 }}>
                        {r.label}
                      </Text>
                    ) : (
                      <Text variant="titleMd" numberOfLines={2}>
                        {r.label}
                      </Text>
                    )}
                    <Text variant="monoMd" color={r.is_free ? theme.colors.secondary : theme.colors.primary}>
                      {racePriceLabel(r)}
                    </Text>
                    {r.price_notes ? (
                      <Text variant="bodySm" tone="muted" numberOfLines={2}>
                        {r.price_notes}
                      </Text>
                    ) : null}
                  </Surface>
                ))}
              </View>
              {!e.is_free ? (
                <Text variant="bodySm" tone="muted">
                  {priceFootnote(format)}
                </Text>
              ) : null}
            </View>
          ) : null}

          {/* Fecha */}
          <InfoCard icon={<CalendarDays size={20} color={theme.colors.primary} strokeWidth={2.25} />} label={infoDateLabel(format)}>
            <Text variant="titleMd">{formatLongDate(e.starts_at)}</Text>
            <Text variant="monoMd" tone="muted">{formatTime(e.starts_at)} · hora de Venezuela</Text>
            {!countdown.isPast && !cancelled ? (
              <Button label="Guardar en mi calendario" icon={CalendarPlus} variant="surface" size="md" loading={calendarBusy} onPress={addToCalendar} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
            ) : null}
          </InfoCard>

          {/* Ubicación */}
          {e.venue_name || e.city ? (
            <InfoCard icon={<MapPin size={20} color={theme.colors.primary} strokeWidth={2.25} />} label={venueLabel(format)}>
              <Text variant="titleMd">{e.venue_name}</Text>
              <Text variant="bodyMd" tone="muted">{[e.venue_address, e.city, e.state].filter(Boolean).join(' · ')}</Text>
              {e.lat != null && e.lng != null ? (
                <View style={{ marginTop: 10 }}>
                  <MiniMap lat={e.lat} lng={e.lng} color={sport.color} />
                </View>
              ) : null}
              <View style={styles.mapButtons}>
                <Button label="Maps" icon={Navigation} variant="surface" size="md" style={{ flex: 1 }} onPress={() => openDirections('google', place, ids)} />
                <Button label="Waze" icon={Navigation} variant="surface" size="md" style={{ flex: 1 }} onPress={() => openDirections('waze', place, ids)} />
              </View>
            </InfoCard>
          ) : null}

          {/* Organizador */}
          {e.organizer_name ? (
            <InfoCard icon={<Trophy size={20} color={theme.colors.primary} strokeWidth={2.25} />} label="Organizador">
              <View style={styles.orgRow}>
                <Text variant="titleMd">{e.organizer_name}</Text>
                {e.organizer_verified ? <BadgeCheck size={18} color={theme.colors.secondary} strokeWidth={2.25} accessibilityLabel="Organizador verificado" /> : null}
              </View>
              {e.organizer_instagram ? (
                <PressableScale onPress={() => openInstagram(e.organizer_instagram!, ids)} style={styles.igRow} accessibilityRole="link" accessibilityLabel={`Abrir Instagram de ${e.organizer_name}`}>
                  <AtSign size={16} color={theme.colors.primary} strokeWidth={2.25} />
                  <Text variant="labelLg" tone="primary">{e.organizer_instagram}</Text>
                  <ExternalLink size={14} color={theme.colors.primary} strokeWidth={2.25} />
                </PressableScale>
              ) : null}
            </InfoCard>
          ) : null}

          {e.description ? (
            <View style={{ gap: 8 }}>
              <SectionTitle index="02" title={aboutTitle(format)} />
              <Text variant="bodyLg" tone="muted">{e.description}</Text>
            </View>
          ) : null}

          <View style={styles.verifiedRow}>
            <BadgeCheck size={16} color={theme.colors.onSurfaceMuted} strokeWidth={2} />
            <Text variant="bodySm" tone="muted" style={{ flex: 1 }}>{formatVerified(e.last_verified_at)}</Text>
            <PressableScale
              onPress={() => router.push({ pathname: '/reportar', params: { type: 'error_report', editionId: e.id, title: e.title } })}
              style={styles.reportBtn}
              accessibilityRole="button"
            >
              <Flag size={14} color={theme.colors.onSurfaceMuted} strokeWidth={2.25} />
              <Text variant="labelMd" tone="muted">Reportar un error</Text>
            </PressableScale>
          </View>
        </View>
      </Animated.ScrollView>

      {/* Header flotante */}
      <View style={[styles.header, { paddingTop: insets.top + 6 }]} pointerEvents="box-none">
        <Animated.View style={[StyleSheet.absoluteFill, headerBg]} pointerEvents="none">
          <Glass edge="bottom" style={StyleSheet.absoluteFill} />
        </Animated.View>
        <IconButton icon={ChevronLeft} appearance="glass" accessibilityLabel="Volver" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Animated.View style={[{ flex: 1, paddingHorizontal: 8 }, headerBg]}>
          <Text variant="titleMd" numberOfLines={1}>{e.title}</Text>
        </Animated.View>
        <SaveButton edition={e} size={44} />
      </View>

      {/* Barra de acciones fija */}
      <Glass edge="top" style={[styles.actionBar, { paddingBottom: insets.bottom + 12 }]}>
        <IconButton icon={Share2} accessibilityLabel="Compartir por WhatsApp" size={54} background={theme.colors.whatsapp} iconColor={theme.colors.onWhatsapp} onPress={() => shareEditionWhatsApp(e)} />
        {target ? (
          <Button
            label={target.label}
            trailingIcon={ExternalLink}
            style={{ flex: 1 }}
            variant={cancelled ? 'surface' : 'primary'}
            onPress={() => openRegistration(e)}
            accessibilityHint="Abre la página oficial del organizador"
          />
        ) : (
          <Button label="Compartir por WhatsApp" icon={Share2} variant="whatsapp" style={{ flex: 1 }} onPress={() => shareEditionWhatsApp(e)} />
        )}
      </Glass>
    </View>
  );
}

/** Cabecera de partido: local, "VS" y visitante, en grande. El título completo queda para lectores de pantalla. */
function VersusHeader({ title, home, away, color }: { title: string; home: string; away: string; color: string }) {
  const theme = useTheme();
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={title} style={{ gap: 6 }}>
      <Text variant="displayMd" importantForAccessibility="no">{home}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ height: 1, flex: 1, backgroundColor: withAlpha(color, 0.4) }} />
        <Text variant="monoMd" color={color}>VS</Text>
        <View style={{ height: 1, flex: 1, backgroundColor: theme.colors.outline }} />
      </View>
      <Text variant="displayMd" importantForAccessibility="no">{away}</Text>
    </View>
  );
}

function SectionTitle({ index, title }: { index: string; title: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
      <Text variant="monoSm" tone="primary">{index} —</Text>
      <Text variant="headlineSm">{title}</Text>
    </View>
  );
}

function InfoCard({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <Surface style={styles.info}>
      <View style={[styles.infoIcon, { backgroundColor: theme.colors.primaryContainer }]}>{icon}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="labelSm" tone="muted">{label}</Text>
        {children}
      </View>
    </Surface>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: insets.top + 8 }}>
      <View style={{ paddingHorizontal: 16 }}>
        <IconButton icon={ChevronLeft} accessibilityLabel="Volver" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </View>
      <View style={{ flex: 1, justifyContent: 'center' }}>{children}</View>
    </View>
  );
}

function NotFound() {
  return (
    <Shell>
      <EmptyState
        icon={SearchX}
        title="No encontramos este evento"
        body="Puede que el organizador lo haya retirado o que el enlace esté incompleto."
        action={{ label: 'Explorar eventos', onPress: () => router.replace('/') }}
      />
    </Shell>
  );
}

function DetailSkeleton() {
  const insets = useSafeAreaInsets();
  return (
    <Shell>
      <SkeletonGroup>
        <View style={{ padding: 16, gap: 14, paddingBottom: insets.bottom }}>
          <Skeleton height={220} radius={20} />
          <Skeleton width={120} height={22} />
          <Skeleton width="90%" height={34} />
          <Skeleton height={96} radius={16} />
          <Skeleton height={120} radius={16} />
        </View>
      </SkeletonGroup>
    </Shell>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, gap: 18 },
  badges: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  countdown: { padding: 18, gap: 12 },
  races: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  race: { padding: 14, gap: 4, flexGrow: 1 },
  info: { flexDirection: 'row', gap: 14, padding: 16 },
  infoIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  mapButtons: { flexDirection: 'row', gap: 8, marginTop: 10 },
  orgRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  igRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, alignSelf: 'flex-start' },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reportBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 },
  header: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 10 },
  actionBar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12 },
});
