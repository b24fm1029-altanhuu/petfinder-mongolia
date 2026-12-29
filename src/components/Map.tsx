import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { UB_CENTER } from '../lib/geo';
import type { Coords } from '../lib/types';
import { color } from '../theme';
import type { IconName } from './icons';
import { MAP_BASE, MAP_RIVER } from './mapBase';
import { Icon, T } from './ui';

export type Pin = Coords & { id: string; kind: 'lost' | 'found' | 'clinic'; label: string; onPress?: () => void };

const looks: Record<Pin['kind'], [string, IconName, string]> = {
  lost: [color.orange, 'paw-print', color.text],
  found: [color.green, 'check', color.inverse],
  clinic: [color.brand, 'stethoscope', color.inverse],
};

/** Давхцсан тэмдэгтүүдийг бага зэрэг холдуулж, бүгдийг дарж болохоор болгоно. */
function spread(points: { left: number; top: number }[]) {
  const out = points.map((p) => ({ ...p }));
  for (let round = 0; round < 12; round++) {
    for (let i = 0; i < out.length; i++) for (let k = i + 1; k < out.length; k++) {
      const [a, b] = [out[i]!, out[k]!];
      const dx = b.left - a.left || 0.5;
      const dy = b.top - a.top || 0.5;
      const d = Math.hypot(dx, dy);
      if (d >= 38) continue;
      const push = (38 - d) / 2 / d;
      a.left -= dx * push; a.top -= dy * push;
      b.left += dx * push; b.top += dy * push;
    }
  }
  return out;
}

function PinMark({ kind }: { kind: Pin['kind'] }) {
  const [bg, icon, tint] = looks[kind];
  return <View style={[s.pin, { backgroundColor: bg }]}><Icon name={icon} size={18} tint={tint} /></View>;
}

const PLACES = [
  { label: 'Сүхбаатарын талбай', ...UB_CENTER },
  { label: 'Зайсан', latitude: 47.8845, longitude: 106.915 },
  { label: 'Сансар', latitude: 47.922, longitude: 106.945 },
];

/**
 * Figma дээр зурсан газрын зураг. Гудамжнууд нь чимэглэл, харин тэмдэгтүүд
 * голоос ямар зүгт, хэдэн км зайтайг бодит байршлаар нь тооцож байрлуулна.
 */
export function MapView({ center, pins, height, radiusKm, places }: { center: Coords; pins: Pin[]; height: number; radiusKm: number; places?: boolean }) {
  const [width, setWidth] = useState(350);
  const ring = Math.min(150, height * 0.36, width * 0.42); // хайлтын тойргийн радиус, px
  const place = (c: Coords) => {
    const kmX = (c.longitude - center.longitude) * 111.32 * Math.cos((center.latitude * Math.PI) / 180);
    const kmY = (c.latitude - center.latitude) * 110.57;
    return { left: width / 2 + (kmX / radiusKm) * ring, top: height / 2 - (kmY / radiusKm) * ring };
  };
  const spots = spread(pins.map(place));
  const inside = (p: { left: number; top: number }) => p.left > 22 && p.left < width - 22 && p.top > 22 && p.top < height - 22;

  return (
    <View style={[s.map, { height }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Base width={width} height={height} scale={1.24} river={height > 400} />
      <View style={[s.ring, { width: ring * 2, height: ring * 2, borderRadius: ring, left: width / 2 - ring, top: height / 2 - ring }]} />
      {places ? PLACES.map((p) => {
        const at = place(p);
        const free = !spots.some((x) => Math.abs(x.left - at.left) < 70 && Math.abs(x.top - at.top - 22) < 30);
        return inside(at) && free ? <T key={p.label} v="captionBold" c={color.muted} style={{ position: 'absolute', width: 130, textAlign: 'center', left: at.left - 65, top: at.top + 14 }}>{p.label}</T> : null;
      }) : null}
      <View style={[s.me, { left: width / 2 - 9, top: height / 2 - 9 }]} />
      {pins.map((p, i) => {
        const at = spots[i]!;
        if (!inside(at)) return null;
        return (
          <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.label} onPress={p.onPress} hitSlop={4}
            style={{ position: 'absolute', left: at.left - 20, top: at.top - 20 }}>
            <PinMark kind={p.kind} />
          </Pressable>
        );
      })}
    </View>
  );
}

/** Нэг цэгтэй жижиг зураг. Дарахад утасны жинхэнэ газрын зураг нээгдэнэ. */
export function MiniMap({ coords, kind, height = 170 }: { coords: Coords; kind: Pin['kind']; height?: number }) {
  const [width, setWidth] = useState(310);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Google Maps дээр нээх" onPress={() => openMaps(coords)}
      style={[s.map, { height, borderRadius: 12 }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Base width={width} height={height} scale={1} />
      <View style={{ position: 'absolute', left: width / 2 - 20, top: height / 2 - 20 }}><PinMark kind={kind} /></View>
    </Pressable>
  );
}

export function openMaps(c: Coords) {
  Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${c.latitude},${c.longitude}`).catch(() => {});
}

function Base({ width, height, scale, river }: { width: number; height: number; scale: number; river?: boolean }) {
  const w = width / scale;
  const h = height / scale;
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${155 - w / 2} ${85 - h / 2} ${w} ${h}" fill="none">${MAP_BASE}${river ? MAP_RIVER : ''}</svg>`;
  return <SvgXml xml={xml} width={width} height={height} />;
}

const s = StyleSheet.create({
  map: { width: '100%', borderRadius: 24, overflow: 'hidden', backgroundColor: '#EAEDE9' },
  pin: { width: 40, height: 40, borderRadius: 20, borderWidth: 3, borderColor: color.card, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', backgroundColor: 'rgba(79,122,105,0.18)' },
  me: { position: 'absolute', width: 18, height: 18, borderRadius: 9, backgroundColor: color.brand, borderWidth: 3, borderColor: color.card },
});
