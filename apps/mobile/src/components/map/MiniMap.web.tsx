import { MapPin } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Text } from '@/components/ui';
import { useTheme } from '@/theme';

/**
 * Vista previa web (solo desarrollo: la app es nativa). react-native-maps no soporta web,
 * así que dibujamos una retícula con el pin y las coordenadas.
 */
export function MiniMap({ lat, lng, color, height = 150 }: { lat: number; lng: number; color: string; height?: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.wrap, { height, borderColor: theme.colors.hairline, backgroundColor: '#121418' }]}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 60" preserveAspectRatio="none">
        {[10, 20, 30, 40, 50].map((y) => (
          <Path key={`h${y}`} d={`M0 ${y} L100 ${y + 4}`} stroke="#20242B" strokeWidth={0.6} />
        ))}
        {[15, 35, 55, 75, 95].map((x) => (
          <Path key={`v${x}`} d={`M${x} 0 L${x - 6} 60`} stroke="#20242B" strokeWidth={0.6} />
        ))}
        <Circle cx={50} cy={30} r={9} fill={color} fillOpacity={0.15} />
      </Svg>
      <View style={styles.center}>
        <MapPin size={28} color={color} fill={color} strokeWidth={1.5} />
        <Text variant="monoSm" tone="muted">
          {lat.toFixed(4)}, {lng.toFixed(4)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 14, overflow: 'hidden', borderWidth: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
