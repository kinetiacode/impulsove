import { contourOpacity, contourPaths, getSport } from '@impulsove/shared';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { memo, useMemo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { withAlpha } from './Badge';
import { sportIcon } from './SportIcon';
import { useTheme } from '@/theme';

export interface SportCoverProps {
  sportSlug: string;
  /** Semilla de la portada generativa (slug de la edición). */
  seed: string;
  imageUrl?: string | null;
  blurhash?: string | null;
  style?: StyleProp<ViewStyle>;
  /** Intensidad del scrim inferior para garantizar contraste del texto encima. */
  scrim?: 'none' | 'soft' | 'strong';
  /** Muestra el icono grande de deporte como marca de agua en portadas generativas. */
  watermark?: boolean;
  children?: ReactNode;
}

/**
 * Portada de evento. Con imagen propia: expo-image con caché en disco + scrim.
 * Sin imagen: portada generativa del color del deporte (curvas de nivel + glow),
 * diseño propio para no depender de fotos de terceros.
 */
export const SportCover = memo(function SportCover({
  sportSlug,
  seed,
  imageUrl,
  blurhash,
  style,
  scrim = 'soft',
  watermark = true,
  children,
}: SportCoverProps) {
  const theme = useTheme();
  const sport = getSport(sportSlug);
  const paths = useMemo(() => contourPaths(seed), [seed]);
  const Icon = sportIcon(sportSlug);
  const bg = theme.isDark ? theme.colors.surfaceLowest : '#1A1D22';

  return (
    <View style={[{ backgroundColor: bg, overflow: 'hidden' }, style]}>
      {imageUrl ? (
        <Image
          source={imageUrl}
          placeholder={blurhash ? { blurhash } : undefined}
          contentFit="cover"
          cachePolicy="disk"
          transition={220}
          style={StyleSheet.absoluteFill}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <>
          <LinearGradient
            colors={[withAlpha(sport.color, 0.55), withAlpha(sport.color, 0.12), 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
            {paths.map((d, i) => (
              <Path key={i} d={d} stroke={sport.color} strokeOpacity={contourOpacity(i)} strokeWidth={0.45} fill="none" />
            ))}
          </Svg>
          {watermark ? (
            <View style={styles.watermark} pointerEvents="none">
              <Icon size={132} color={withAlpha(sport.color, 0.18)} strokeWidth={1.25} />
            </View>
          ) : null}
        </>
      )}
      {scrim !== 'none' ? (
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', withAlpha(theme.colors.scrim, scrim === 'strong' ? 0.92 : 0.6)]}
          locations={[scrim === 'strong' ? 0.25 : 0.45, 1]}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {children}
    </View>
  );
});

const styles = StyleSheet.create({
  watermark: { position: 'absolute', right: -18, top: -10, transform: [{ rotate: '-12deg' }] },
});
