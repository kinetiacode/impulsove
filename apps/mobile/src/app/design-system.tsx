import { FEATURED_CITIES, formatEventDateTime, getCountdown, SPORT_LIST } from '@rutave/shared';
import { router } from 'expo-router';
import { Bookmark, CalendarPlus, ExternalLink, Filter, Moon, Search, Share2, Sun } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AmbientGlow,
  Badge,
  Button,
  Chip,
  CountdownBadge,
  CountdownDisplay,
  EmptyState,
  FeaturedBadge,
  FeedSkeleton,
  FreeBadge,
  Glass,
  IconButton,
  SectionHeader,
  SportBadge,
  SportCover,
  sportIcon,
  Surface,
  Text,
} from '@/components/ui';
import { useTheme, useThemePreference } from '@/theme';

/**
 * Catálogo vivo del design system (solo desarrollo). En builds de producción redirige
 * a la app, así que no existe como pantalla visible para usuarios ni revisores de tienda.
 */
export default function DesignSystemScreen() {
  const theme = useTheme();
  const { setPreference } = useThemePreference();
  const insets = useSafeAreaInsets();
  const [sports, setSports] = useState<string[]>(['running']);
  const [city, setCity] = useState('caracas');
  const [saved, setSaved] = useState(false);
  const [nextRace] = useState(() => new Date(Date.now() + 8 * 86_400_000 + 5 * 3_600_000).toISOString());

  if (!__DEV__) {
    router.replace('/');
    return null;
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 72, paddingBottom: insets.bottom + 48, paddingHorizontal: 16, gap: 32 }}>
        {/* Hero */}
        <View>
          <AmbientGlow cy={0.1} />
          <Text variant="monoSm" tone="primary">00 — DESIGN SYSTEM</Text>
          <Text variant="displayMd" style={{ marginTop: 8 }}>
            Ruta<Text variant="displayMd" tone="primary">VE</Text>
          </Text>
          <Text variant="bodyLg" tone="muted" style={{ marginTop: 4 }}>
            Tokens, tipografía y componentes base. Oscuro deportivo por defecto.
          </Text>
          <View style={styles.row}>
            <Button label="Oscuro" icon={Moon} variant={theme.isDark ? 'primary' : 'outline'} size="md" onPress={() => setPreference('dark')} />
            <Button label="Claro" icon={Sun} variant={!theme.isDark ? 'primary' : 'outline'} size="md" onPress={() => setPreference('light')} />
          </View>
        </View>

        {/* Tipografía */}
        <View style={{ gap: 8 }}>
          <SectionHeader index="01" title="Tipografía" />
          <Text variant="headlineLg">Plus Jakarta Sans 800</Text>
          <Text variant="headlineMd">Titular medio · 22/28</Text>
          <Text variant="bodyLg">Instrument Sans para el cuerpo: legible en pantallas pequeñas y con datos móviles.</Text>
          <Text variant="monoLg">29 NOV · 06:00 · 21,1K · $35</Text>
          <Text variant="labelSm" tone="muted">Etiqueta compacta en mayúsculas</Text>
        </View>

        {/* Color */}
        <View style={{ gap: 12 }}>
          <SectionHeader index="02" title="Deportes" meta={`${SPORT_LIST.length} colores`} />
          <View style={styles.wrap}>
            {SPORT_LIST.map((s) => {
              const Icon = sportIcon(s.slug);
              return (
                <View key={s.slug} style={styles.swatch}>
                  <View style={[styles.swatchColor, { backgroundColor: s.color }]}>
                    <Icon size={18} color={s.onColor} strokeWidth={2.25} />
                  </View>
                  <Text variant="labelMd">{s.name}</Text>
                  <Text variant="monoSm" tone="muted">{s.color}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Chips */}
        <View style={{ gap: 12 }}>
          <SectionHeader index="03" title="Chips y filtros" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {SPORT_LIST.map((s) => (
              <Chip
                key={s.slug}
                label={s.name}
                icon={sportIcon(s.slug)}
                accent={s.color}
                onAccent={s.onColor}
                selected={sports.includes(s.slug)}
                onPress={() => setSports((prev) => (prev.includes(s.slug) ? prev.filter((x) => x !== s.slug) : [...prev, s.slug]))}
              />
            ))}
          </ScrollView>
          <View style={styles.wrap}>
            {FEATURED_CITIES.map((c) => (
              <Chip key={c.slug} size="sm" label={c.name} selected={city === c.slug} onPress={() => setCity(c.slug)} />
            ))}
          </View>
          <View style={styles.wrap}>
            <SportBadge slug="trail" />
            <SportBadge slug="running" appearance="solid" />
            <FreeBadge />
            <FeaturedBadge />
            <CountdownBadge label={getCountdown(nextRace).label} />
            <CountdownBadge label="Mañana" />
            <Badge label="ASFALTO" color={theme.colors.onSurfaceMuted} />
          </View>
        </View>

        {/* Botones */}
        <View style={{ gap: 12 }}>
          <SectionHeader index="04" title="Acciones" />
          <Button label="Inscribirme / Más info" trailingIcon={ExternalLink} onPress={() => undefined} fullWidth />
          <Button label="Compartir por WhatsApp" icon={Share2} variant="whatsapp" onPress={() => undefined} fullWidth />
          <View style={styles.row}>
            <Button label="Agendar" icon={CalendarPlus} variant="surface" size="md" onPress={() => undefined} />
            <Button label="Unirme gratis" variant="secondary" size="md" onPress={() => undefined} />
            <Button label="Enviando" loading size="md" onPress={() => undefined} />
          </View>
          <View style={styles.row}>
            <IconButton icon={Search} accessibilityLabel="Buscar" onPress={() => undefined} />
            <IconButton icon={Filter} accessibilityLabel="Filtros" badge={3} onPress={() => undefined} />
            <IconButton
              icon={Bookmark}
              accessibilityLabel={saved ? 'Quitar de Mis Eventos' : 'Guardar en Mis Eventos'}
              active={saved}
              activeColor={theme.colors.primary}
              onPress={() => setSaved((v) => !v)}
            />
            <IconButton icon={Share2} accessibilityLabel="Compartir" appearance="primary" onPress={() => undefined} />
          </View>
        </View>

        {/* Tarjeta + countdown */}
        <View style={{ gap: 12 }}>
          <SectionHeader index="05" title="Tarjetas" meta="portada generativa" />
          <Surface accentBorder="rgba(255,90,31,0.35)">
            <SportCover sportSlug="running" seed="la-media-hipereventos-2026" style={{ height: 170 }}>
              <View style={styles.coverBadges}>
                <SportBadge slug="running" appearance="glass" />
                <CountdownBadge label={getCountdown(nextRace).label} appearance="glass" />
              </View>
            </SportCover>
            <View style={{ padding: 16, gap: 6 }}>
              <Text variant="headlineSm">La Media Hipereventos 21K</Text>
              <Text variant="monoSm" tone="muted">{formatEventDateTime(nextRace)}</Text>
              <Text variant="bodyMd" tone="muted">Av. Río de Janeiro, Las Mercedes · Caracas</Text>
            </View>
          </Surface>
          <Surface level="elevated" style={{ padding: 20, gap: 12 }}>
            <AmbientGlow intensity={0.18} cy={0} />
            <Text variant="labelSm" tone="primary">Tu próximo desafío</Text>
            <CountdownDisplay startsAt={nextRace} showSeconds />
          </Surface>
          <View style={styles.row}>
            {(['trail', 'natacion', 'run-clubs'] as const).map((s) => (
              <SportCover key={s} sportSlug={s} seed={`demo-${s}`} style={{ flex: 1, height: 90, borderRadius: 12 }} scrim="none" />
            ))}
          </View>
        </View>

        {/* Skeleton */}
        <View style={{ gap: 12 }}>
          <SectionHeader index="06" title="Carga (shimmer)" />
          <FeedSkeleton count={1} />
        </View>

        {/* Vacío */}
        <View style={{ gap: 12 }}>
          <SectionHeader index="07" title="Estado vacío" />
          <Surface>
            <EmptyState
              icon={Bookmark}
              title="Aún no guardas carreras"
              body="Toca el marcador en cualquier evento y aparecerá aquí con su cuenta regresiva."
              action={{ label: 'Explorar eventos', onPress: () => undefined }}
            />
          </Surface>
        </View>
      </ScrollView>

      {/* Header flotante translúcido */}
      <Glass edge="bottom" style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Text variant="titleMd">Design System</Text>
        <Text variant="monoSm" tone="muted">v0.1</Text>
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: { width: '30%', gap: 4 },
  swatchColor: { height: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  coverBadges: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', gap: 6 },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
