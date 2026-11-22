import { LinearGradient } from 'expo-linear-gradient';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { Surface } from './Surface';

/**
 * Un solo reloj de shimmer compartido por todos los bloques de un grupo:
 * menos trabajo en el hilo de UI que una animación por bloque (gama baja).
 */
const ShimmerContext = createContext<SharedValue<number> | null>(null);

export function SkeletonGroup({ children }: { children: ReactNode }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, [progress]);
  return (
    <ShimmerContext.Provider value={progress}>
      <View accessibilityLabel="Cargando contenido" accessibilityRole="progressbar">
        {children}
      </View>
    </ShimmerContext.Provider>
  );
}

export interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

const SHIMMER_WIDTH = 220;

export function Skeleton({ width = '100%', height = 14, radius = 6, style }: SkeletonProps) {
  const theme = useTheme();
  const shared = useContext(ShimmerContext);
  const local = useSharedValue(0);
  const progress = shared ?? local;

  useEffect(() => {
    if (shared) return;
    local.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, [shared, local]);

  const shimmer = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(progress.value, [0, 1], [-SHIMMER_WIDTH, 420]) }],
  }));

  return (
    <View
      style={[
        { width, height, borderRadius: radius, backgroundColor: theme.colors.surfaceElevated, overflow: 'hidden' },
        style,
      ]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { width: SHIMMER_WIDTH }, shimmer]}>
        <LinearGradient
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          colors={['transparent', theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.65)', 'transparent']}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

/** Esqueleto con la forma exacta de la tarjeta de evento del feed. */
export function EventCardSkeleton() {
  const theme = useTheme();
  return (
    <Surface style={{ marginBottom: theme.spacing.lg }}>
      <Skeleton height={148} radius={0} />
      <View style={{ padding: theme.spacing.lg, gap: theme.spacing.sm }}>
        <Skeleton width={72} height={20} />
        <Skeleton width="85%" height={22} />
        <Skeleton width="55%" />
        <Skeleton width="65%" />
        <View style={{ flexDirection: 'row', gap: 6, marginTop: theme.spacing.xs }}>
          <Skeleton width={44} height={26} radius={8} />
          <Skeleton width={44} height={26} radius={8} />
          <Skeleton width={44} height={26} radius={8} />
        </View>
      </View>
    </Surface>
  );
}

export function FeedSkeleton({ count = 3 }: { count?: number }) {
  return (
    <SkeletonGroup>
      {Array.from({ length: count }, (_, i) => (
        <EventCardSkeleton key={i} />
      ))}
    </SkeletonGroup>
  );
}
