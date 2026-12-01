import { getSport, VENEZUELA_CENTER, type EditionCardRow } from '@impulsove/shared';
import * as Location from 'expo-location';
import { LocateFixed } from 'lucide-react-native';
import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import Supercluster from 'supercluster';
import { IconButton, Text } from '@/components/ui';
import { useTheme } from '@/theme';
import { darkMapStyle } from './mapStyle';

type PointProps = { id: string; color: string };

export interface EventsMapHandle {
  focus: (lat: number, lng: number) => void;
}

function zoomForRegion(r: Region): number {
  return Math.max(0, Math.min(20, Math.round(Math.log2(360 / Math.max(r.longitudeDelta, 0.0001)))));
}

/**
 * Mapa oscuro con pines por color de deporte y clustering (supercluster, sin dependencias
 * nativas extra). Al tocar un cluster hace zoom; al tocar un pin selecciona la edición.
 */
export const EventsMap = forwardRef<
  EventsMapHandle,
  {
    editions: EditionCardRow[];
    selectedId: string | null;
    onSelect: (id: string | null) => void;
    initialRegion?: Region;
    bottomInset: number;
  }
>(function EventsMap({ editions, selectedId, onSelect, initialRegion, bottomInset }, ref) {
  const theme = useTheme();
  const mapRef = useRef<MapView>(null);
  const start: Region = initialRegion ?? { latitude: VENEZUELA_CENTER.lat, longitude: VENEZUELA_CENTER.lng, latitudeDelta: VENEZUELA_CENTER.latitudeDelta, longitudeDelta: VENEZUELA_CENTER.longitudeDelta };
  const [region, setRegion] = useState<Region>(start);
  const [locating, setLocating] = useState(false);

  useImperativeHandle(ref, () => ({
    focus: (lat, lng) => mapRef.current?.animateToRegion({ latitude: lat, longitude: lng, latitudeDelta: 0.08, longitudeDelta: 0.08 }, 350),
  }));

  const index = useMemo(() => {
    const sc = new Supercluster<PointProps>({ radius: 56, maxZoom: 15 });
    sc.load(
      editions
        .filter((e) => e.lat != null && e.lng != null)
        .map((e) => ({
          type: 'Feature' as const,
          properties: { id: e.id, color: getSport(e.sport_slug).color },
          geometry: { type: 'Point' as const, coordinates: [e.lng!, e.lat!] },
        })),
    );
    return sc;
  }, [editions]);

  const clusters = useMemo(() => {
    const bbox: [number, number, number, number] = [
      region.longitude - region.longitudeDelta / 2,
      region.latitude - region.latitudeDelta / 2,
      region.longitude + region.longitudeDelta / 2,
      region.latitude + region.latitudeDelta / 2,
    ];
    return index.getClusters(bbox, zoomForRegion(region));
  }, [index, region]);

  async function locate() {
    setLocating(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.granted) {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        mapRef.current?.animateToRegion({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, latitudeDelta: 0.25, longitudeDelta: 0.25 }, 400);
      }
    } finally {
      setLocating(false);
    }
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        customMapStyle={theme.isDark ? darkMapStyle : undefined}
        userInterfaceStyle={theme.isDark ? 'dark' : 'light'}
        initialRegion={start}
        onRegionChangeComplete={setRegion}
        onPress={() => onSelect(null)}
        showsUserLocation
        showsMyLocationButton={false}
        toolbarEnabled={false}
        showsCompass={false}
        mapPadding={{ top: 0, right: 0, bottom: bottomInset, left: 0 }}
      >
        {clusters.map((c) => {
          const [lng, lat] = c.geometry.coordinates as [number, number];
          if ('cluster' in c.properties && c.properties.cluster) {
            const count = c.properties.point_count;
            const clusterId = c.properties.cluster_id;
            return (
              <Marker
                key={`c-${clusterId}`}
                coordinate={{ latitude: lat, longitude: lng }}
                tracksViewChanges={false}
                onPress={() => {
                  const zoom = Math.min(index.getClusterExpansionZoom(clusterId), 16);
                  const delta = 360 / 2 ** zoom;
                  mapRef.current?.animateToRegion({ latitude: lat, longitude: lng, latitudeDelta: delta, longitudeDelta: delta }, 350);
                }}
                accessibilityLabel={`${count} eventos en esta zona`}
              >
                <View style={[styles.cluster, { backgroundColor: theme.colors.primary, borderColor: theme.colors.background }]}>
                  <Text variant="monoMd" color={theme.colors.onPrimary}>{count}</Text>
                </View>
              </Marker>
            );
          }
          const p = c.properties as PointProps;
          const selected = p.id === selectedId;
          return (
            <Marker
              key={`p-${p.id}-${selected ? 1 : 0}`}
              coordinate={{ latitude: lat, longitude: lng }}
              tracksViewChanges={false}
              onPress={(ev) => {
                ev.stopPropagation();
                onSelect(p.id);
              }}
              zIndex={selected ? 10 : 1}
            >
              <View style={[styles.pin, { backgroundColor: p.color, borderColor: selected ? '#F5F6F7' : theme.colors.background, transform: [{ scale: selected ? 1.25 : 1 }] }]} />
            </Marker>
          );
        })}
      </MapView>
      <IconButton
        icon={LocateFixed}
        appearance="glass"
        accessibilityLabel="Centrar en mi ubicación"
        onPress={locate}
        active={locating}
        style={[styles.locate, { bottom: bottomInset + 16 }]}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  cluster: { minWidth: 40, height: 40, borderRadius: 20, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  pin: { width: 20, height: 20, borderRadius: 10, borderWidth: 3 },
  locate: { position: 'absolute', right: 16 },
});
