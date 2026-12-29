import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import MapView, { Circle, Marker, type Region } from 'react-native-maps';
import { color, themed, useTheme } from '../theme';
import type { MapPin, PetMapProps } from './mapTypes';
import { T } from './ui';

// iPhone дээр Apple Maps, Android дээр Google Maps. Хөтчийн хувилбар нь PetMap.web.tsx.

export function PetMap({ center, spanKm, pins = [], onPin, onEmpty, onMove, circleKm, goTo, me, still, style }: PetMapProps) {
  const map = useRef<MapView>(null);
  const mode = useTheme();
  const delta = spanKm / 111;
  const region = { ...center, latitudeDelta: delta, longitudeDelta: delta };
  useEffect(() => { if (goTo) map.current?.animateToRegion({ ...goTo.at, latitudeDelta: 0.03, longitudeDelta: 0.03 }, 500); }, [goTo]);
  const moved = (r: Region) => onMove?.({ latitude: r.latitude, longitude: r.longitude }, {
    south: r.latitude - r.latitudeDelta / 2, north: r.latitude + r.latitudeDelta / 2,
    west: r.longitude - r.longitudeDelta / 2, east: r.longitude + r.longitudeDelta / 2,
  });
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: color.mint }, style]} pointerEvents={still ? 'none' : 'auto'}>
      <MapView ref={map} style={StyleSheet.absoluteFill} initialRegion={region} userInterfaceStyle={mode} onMapReady={() => moved(region)} onRegionChangeComplete={moved} onPress={(e) => { if (e.nativeEvent.action !== 'marker-press') onEmpty?.(); }}
        scrollEnabled={!still} zoomEnabled={!still} rotateEnabled={false} pitchEnabled={false} toolbarEnabled={false} showsPointsOfInterests={false} showsCompass={false}>
        {circleKm ? <Circle center={center} radius={circleKm * 1000} fillColor="rgba(215,164,91,0.25)" strokeColor="#D7A45B" strokeWidth={2} /> : null}
        {me ? <Marker coordinate={me} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}><View style={s.me} /></Marker> : null}
        {pins.map((p) => <PhotoMarker key={`${p.id}-${p.count}-${p.selected}-${mode}`} pin={p} onPress={() => onPin?.(p.id)} />)}
      </MapView>
    </View>
  );
}

function PhotoMarker({ pin, onPress }: { pin: MapPin; onPress: () => void }) {
  // Зураг ачаалагдтал тэмдэгтийг дахин зурна, дараа нь зогсоож зургийг гацуулахгүй.
  const [live, setLive] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLive(false), 8000); return () => clearTimeout(t); }, []);
  return (
    <Marker coordinate={pin} anchor={{ x: 0.5, y: 1 }} centerOffset={{ x: 0, y: -32 }} tracksViewChanges={live} onPress={onPress} accessibilityLabel={pin.label} zIndex={pin.selected ? 2 : 1}>
      <View style={s.wrap}>
        <View style={[s.pin, { borderColor: pin.kind === 'lost' ? color.orange : color.green }, pin.selected && s.on]}>
          <Image source={{ uri: pin.photo }} style={s.photo} onLoadEnd={() => setTimeout(() => setLive(false), 300)} />
        </View>
        <View style={[s.tail, { borderTopColor: pin.kind === 'lost' ? color.orange : color.green }]} />
        {pin.count > 1 ? <View style={s.count}><T v="captionBold" c={color.inverse} maxFontSizeMultiplier={1}>{pin.count}</T></View> : null}
      </View>
    </Marker>
  );
}

const s = themed(() => ({
  wrap: { width: 64, height: 64, alignItems: 'center' },
  pin: { width: 54, height: 54, borderRadius: 27, borderWidth: 4, backgroundColor: color.card, overflow: 'hidden' },
  on: { borderColor: color.accent },
  photo: { width: '100%', height: '100%' },
  tail: { marginTop: -2, width: 0, height: 0, borderLeftWidth: 7, borderRightWidth: 7, borderTopWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  count: { position: 'absolute', right: 0, top: 0, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: color.brand },
  me: { width: 20, height: 20, borderRadius: 10, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#2F7DE1' },
}));
