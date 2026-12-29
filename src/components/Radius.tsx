import { useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { setState, useStore } from '../lib/store';
import { color } from '../theme';
import { Button, Row, Sheet, T } from './ui';

const MIN = 1;
const MAX = 20;
export const setRadius = (radius: number) => setState((s) => ({ settings: { ...s.settings, radius } }));

/** Хайлтын радиусын гулсуур. */
export function RadiusSlider() {
  const { radius } = useStore().settings;
  const [width, setWidth] = useState(1);
  const size = useRef(1);
  const start = useRef(0);
  const [pan] = useState(() => {
    const move = (x: number) => setRadius(Math.round(Math.min(MAX, Math.max(MIN, MIN + (x / size.current) * (MAX - MIN)))));
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => { start.current = e.nativeEvent.locationX; move(start.current); },
      onPanResponderMove: (_, g) => move(start.current + g.dx),
    });
  });
  const at = ((radius - MIN) / (MAX - MIN)) * width;
  return (
    <View style={{ gap: 8 }}>
      <Row><T v="smallBold" style={{ flex: 1 }}>Хайлтын радиус</T><T v="smallBold" c={color.brand}>{radius} км</T></Row>
      <View {...pan.panHandlers} style={s.area} accessible accessibilityRole="adjustable" accessibilityLabel="Хайлтын радиус"
        accessibilityValue={{ min: MIN, max: MAX, now: radius }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => setRadius(Math.min(MAX, Math.max(MIN, radius + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
        onLayout={(e) => { size.current = e.nativeEvent.layout.width; setWidth(size.current); }}>
        <View pointerEvents="none" style={s.track}><View style={[s.fill, { width: at }]} /></View>
        <View pointerEvents="none" style={[s.thumb, { left: Math.min(width - 24, Math.max(0, at - 12)) }]} />
      </View>
    </View>
  );
}

export function RadiusSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Шүүлтүүр">
      <RadiusSlider />
      <Button label="Болсон" icon="check" onPress={onClose} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  area: { height: 40, justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, backgroundColor: color.mint, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: color.brand },
  thumb: { position: 'absolute', width: 24, height: 24, borderRadius: 12, borderWidth: 4, borderColor: color.brand, backgroundColor: color.card },
});
