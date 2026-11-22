import type { BottomTabBarProps } from 'expo-router/tabs';
import { Bookmark, Compass, Map as MapIcon, Settings, Users, type LucideIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass, PressableScale, Text } from '@/components/ui';
import { useFavorites } from '@/state/favorites';
import { useTheme } from '@/theme';

export const TAB_BAR_HEIGHT = 64;

const TABS: Record<string, { label: string; icon: LucideIcon; accent?: 'secondary' }> = {
  index: { label: 'Explorar', icon: Compass },
  'run-clubs': { label: 'Run Clubs', icon: Users, accent: 'secondary' },
  mapa: { label: 'Mapa', icon: MapIcon },
  'mis-eventos': { label: 'Mis Eventos', icon: Bookmark },
  ajustes: { label: 'Ajustes', icon: Settings },
};

/** Tab bar flotante de vidrio con indicador animado (spring) y contador de guardados. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { ids } = useFavorites();
  const routes = state.routes.filter((r) => r.name in TABS);

  return (
    <Glass edge="top" style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8), height: TAB_BAR_HEIGHT + Math.max(insets.bottom, 8) }]}>
      <View style={styles.row} accessibilityRole="tablist">
        {routes.map((route) => {
          const index = state.routes.indexOf(route);
          const focused = state.index === index;
          const meta = TABS[route.name]!;
          const accent = meta.accent === 'secondary' ? theme.colors.secondary : theme.colors.primary;
          return (
            <TabItem
              key={route.key}
              label={meta.label}
              icon={meta.icon}
              focused={focused}
              accent={accent}
              badge={route.name === 'mis-eventos' && ids.length > 0 ? ids.length : undefined}
              onPress={() => {
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
            />
          );
        })}
      </View>
    </Glass>
  );
}

function TabItem({
  label,
  icon: Icon,
  focused,
  accent,
  badge,
  onPress,
  onLongPress,
}: {
  label: string;
  icon: LucideIcon;
  focused: boolean;
  accent: string;
  badge?: number;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const theme = useTheme();
  const progress = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    progress.value = withSpring(focused ? 1 : 0, theme.motion.spring.press);
  }, [focused, progress, theme.motion.spring.press]);

  const pill = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scaleX: 0.6 + progress.value * 0.4 }],
  }));
  const color = focused ? accent : theme.colors.onSurfaceMuted;

  return (
    <PressableScale
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={badge ? `${label}, ${badge} guardados` : label}
      style={styles.item}
      scaleTo={0.92}
    >
      <View style={styles.iconWrap}>
        <Animated.View style={[styles.pill, { backgroundColor: `${accent}22` }, pill]} />
        <Icon size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
        {badge ? (
          <View style={[styles.badge, { backgroundColor: theme.colors.primary, borderColor: theme.colors.background }]}>
            <Text variant="monoSm" color={theme.colors.onPrimary} style={styles.badgeText}>
              {badge > 9 ? '9+' : badge}
            </Text>
          </View>
        ) : null}
      </View>
      <Text variant="labelSm" color={color} uppercase={false} numberOfLines={1} style={{ letterSpacing: 0.2 }}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, paddingTop: 6 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 48 },
  iconWrap: { width: 56, height: 30, alignItems: 'center', justifyContent: 'center' },
  pill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 15 },
  badge: {
    position: 'absolute',
    top: -2,
    right: 6,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 10, lineHeight: 12 },
});
