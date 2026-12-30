import type { LayerGroup, Map as LeafletMap } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { color, useTheme } from '../theme';
import type { PetMapProps } from './mapTypes';

// Хөтөч дээр OpenStreetMap. Утасны хувилбар нь PetMap.tsx.

const escape = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function PetMap(props: PetMapProps) {
  const { center, spanKm, pins = [], circleKm, goTo, me, still, style } = props;
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const mode = useTheme();

  useEffect(() => {
    let made: LeafletMap | undefined;
    let gone = false;
    import('leaflet').then(({ default: L }) => {
      if (gone || !box.current) return;
      const on = !still;
      made = L.map(box.current, { zoomControl: false, dragging: on, scrollWheelZoom: on, doubleClickZoom: on, touchZoom: on, keyboard: on, boxZoom: on });
      made.attributionControl.setPrefix(false);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(made);
      layer.current = L.layerGroup().addTo(made);
      const moved = () => {
        const c = made!.getCenter();
        const b = made!.getBounds();
        latest.current.onMove?.({ latitude: c.lat, longitude: c.lng }, { south: b.getSouth(), north: b.getNorth(), west: b.getWest(), east: b.getEast() });
      };
      made.on('moveend', moved);
      made.on('click', () => latest.current.onEmpty?.());
      const half = spanKm / 222;
      made.fitBounds([[center.latitude - half, center.longitude - half], [center.latitude + half, center.longitude + half]], { animate: false });
      setMap(made);
    });
    return () => { gone = true; made?.remove(); };
  }, []);

  useEffect(() => { if (map && goTo) map.flyTo([goTo.at.latitude, goTo.at.longitude], 14, { duration: 0.6 }); }, [map, goTo]);

  const shape = JSON.stringify([pins, me, circleKm, center, mode]);
  useEffect(() => {
    if (!map) return;
    import('leaflet').then(({ default: L }) => {
      const group = layer.current;
      if (!group) return;
      group.clearLayers();
      if (circleKm) L.circle([center.latitude, center.longitude], { radius: circleKm * 1000, color: '#D7A45B', weight: 2, fillOpacity: 0.25, interactive: false }).addTo(group);
      if (me) L.marker([me.latitude, me.longitude], { interactive: false, icon: L.divIcon({ className: '', iconSize: [20, 20], html: '<div style="box-sizing:border-box;width:20px;height:20px;border-radius:10px;border:3px solid #fff;background:#2F7DE1;box-shadow:0 1px 4px #0006"></div>' }) }).addTo(group);
      for (const p of pins) {
        const ring = p.selected ? color.accent : p.kind === 'lost' ? color.orange : color.green;
        const count = p.count > 1 ? `<div style="position:absolute;right:-4px;top:-4px;min-width:22px;height:22px;border-radius:11px;background:${color.brand};color:#fff;font:600 13px/22px Inter_600SemiBold,sans-serif;text-align:center">${p.count}</div>` : '';
        const html = `<div style="position:relative;width:54px;height:62px"><div style="box-sizing:border-box;width:54px;height:54px;border-radius:27px;border:4px solid ${ring};background:${color.card} center/cover url('${encodeURI(p.photo).replace(/'/g, '%27')}');box-shadow:0 2px 8px #0005"></div><div style="margin:-2px auto 0;width:0;border:7px solid transparent;border-top:10px solid ${ring};border-bottom:0"></div>${count}</div>`;
        L.marker([p.latitude, p.longitude], { alt: escape(p.label), title: p.label, zIndexOffset: p.selected ? 1000 : 0, icon: L.divIcon({ className: '', iconSize: [54, 62], iconAnchor: [27, 62], html }) })
          .on('click', () => latest.current.onPin?.(p.id)).addTo(group);
      }
    });
  }, [map, shape]);

  return (
    <View style={[{ overflow: 'hidden', backgroundColor: color.mint, zIndex: 0 }, style]} pointerEvents={still ? 'none' : 'auto'}>
      <div ref={box} style={{ position: 'absolute', inset: 0, isolation: 'isolate', background: color.mint, filter: undefined }} data-map={mode} />
      {mode === 'dark' ? <style>{'[data-map="dark"] .leaflet-tile-pane{filter:invert(1) hue-rotate(180deg) brightness(.85) contrast(.9)}'}</style> : null}
    </View>
  );
}
