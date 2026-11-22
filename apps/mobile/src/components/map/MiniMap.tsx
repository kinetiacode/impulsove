import { StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { Platform } from 'react-native';
import { useTheme } from '@/theme';
import { darkMapStyle } from './mapStyle';

/** Mini-mapa estático (liteMode en Android) para la ficha: no captura gestos del scroll. */
export function MiniMap({ lat, lng, color, height = 150 }: { lat: number; lng: number; color: string; height?: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.wrap, { height, borderColor: theme.colors.hairline }]} pointerEvents="none">
      <MapView
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        customMapStyle={theme.isDark ? darkMapStyle : undefined}
        userInterfaceStyle={theme.isDark ? 'dark' : 'light'}
        liteMode
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        initialRegion={{ latitude: lat, longitude: lng, latitudeDelta: 0.012, longitudeDelta: 0.012 }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Marker coordinate={{ latitude: lat, longitude: lng }} pinColor={color} tracksViewChanges={false} />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 14, overflow: 'hidden', borderWidth: 1 },
});
