import { formatNextSession, formatWeeklySchedule, type RunClubCardRow } from '@rutave/shared';
import { AtSign, Gauge, MapPin, Navigation, Share2 } from 'lucide-react-native';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Badge, Button, FreeBadge, IconButton, SportBadge, Surface, Text, withAlpha } from '@/components/ui';
import { openDirections, openInstagram, shareRunClubWhatsApp } from '@/lib/actions';
import { useTheme } from '@/theme';

/** Tarjeta de grupo o club (cualquier deporte): horario semanal, próxima sesión, punto de encuentro y acciones reales. */
export const RunClubCard = memo(function RunClubCard({ club }: { club: RunClubCardRow }) {
  const theme = useTheme();
  // Run clubs conservan el lima de la marca; el resto de deportes usa su propio color.
  const lime = club.sport_slug === 'run-clubs' ? theme.colors.secondary : club.sport_color;
  const next = formatNextSession(club.day_of_week, club.start_time);
  const isSoon = next.startsWith('Hoy') || next.startsWith('Mañana');
  const ids = { sessionId: club.id, organizerId: club.organizer_id };
  const initials = club.title
    .split(/\s+/)
    .filter((w) => /[A-Za-zÁÉÍÓÚÑ]/.test(w[0] ?? ''))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

  return (
    <Surface style={styles.card}>
      <View style={styles.top}>
        <View style={[styles.avatar, { backgroundColor: withAlpha(lime, 0.14), borderColor: withAlpha(lime, 0.35) }]}>
          <Text variant="labelLg" color={lime}>{initials}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="headlineSm" numberOfLines={1}>{club.title}</Text>
          <Text variant="monoSm" tone="muted" numberOfLines={1}>{formatWeeklySchedule(club.day_of_week, club.start_time)}</Text>
        </View>
        <FreeBadge />
      </View>

      <View style={styles.row}>
        <Badge label={`Próxima: ${next}`} color={isSoon ? theme.colors.tertiary : lime} mono />
        {club.sport_slug !== 'run-clubs' ? <SportBadge slug={club.sport_slug} /> : null}
      </View>

      <View style={styles.meta}>
        <MapPin size={15} color={theme.colors.onSurfaceMuted} strokeWidth={2.25} />
        <Text variant="bodyMd" tone="muted" style={{ flex: 1 }}>{club.meeting_point}, {club.city}</Text>
      </View>
      {club.distance_label || club.pace_info ? (
        <View style={styles.meta}>
          <Gauge size={15} color={theme.colors.onSurfaceMuted} strokeWidth={2.25} />
          <Text variant="bodyMd" tone="muted" style={{ flex: 1 }}>{[club.distance_label, club.pace_info].filter(Boolean).join(' · ')}</Text>
        </View>
      ) : null}
      {club.description ? (
        <Text variant="bodySm" tone="muted" numberOfLines={2}>{club.description}</Text>
      ) : null}

      <View style={styles.actions}>
        <Button
          label="Cómo llegar"
          icon={Navigation}
          variant="surface"
          size="md"
          style={{ flex: 1 }}
          onPress={() => openDirections('google', { lat: club.lat, lng: club.lng, query: `${club.meeting_point}, ${club.city}, Venezuela` }, ids)}
        />
        {club.instagram_handle ? (
          <Button label="Instagram" icon={AtSign} variant="surface" size="md" style={{ flex: 1 }} onPress={() => openInstagram(club.instagram_handle!, ids)} />
        ) : null}
        <IconButton
          icon={Share2}
          size={40}
          background={theme.colors.whatsapp}
          iconColor={theme.colors.onWhatsapp}
          accessibilityLabel={`Compartir ${club.title} por WhatsApp`}
          onPress={() => shareRunClubWhatsApp(club)}
        />
      </View>
    </Surface>
  );
});

const styles = StyleSheet.create({
  card: { padding: 16, gap: 10 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 6 },
  meta: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  actions: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 4 },
});
