import { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Coords } from '../lib/types';
import { color, themed } from '../theme';
import { PetMap } from './PetMap';
import { Button, Icon, IconButton, Row, T } from './ui';

/** Газрын зургийг хөдөлгөж, голын тэмдгээр байршил заана. */
export function PlacePicker({ open, start, near, onPick, onClose }: { open: boolean; start: Coords; near?: boolean; onPick: (c: Coords) => void; onClose: () => void }) {
  const { top, bottom } = useSafeAreaInsets();
  const [at, setAt] = useState<Coords | null>(null);
  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: color.page }}>
        <Row style={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: 12 }}>
          <View style={{ flex: 1 }}><T v="h2">Газраа заана уу</T><T v="caption">Зургийг хөдөлгөөд тэмдгийг таараарай.</T></View>
          <IconButton name="x" label="Газрын зураг хаах" onPress={onClose} />
        </Row>
        <View style={{ flex: 1 }}>
          <PetMap center={start} spanKm={near ? 2 : 6} onMove={setAt} style={StyleSheet.absoluteFill} />
          <View pointerEvents="none" style={s.middle}>
            <View style={s.pin}><Icon name="paw-print" size={24} tint={color.onOrange} /></View>
            <View style={s.stick} />
          </View>
        </View>
        <View style={{ padding: 20, paddingBottom: bottom + 16 }}><Button label="Энд" icon="check" onPress={() => { onPick(at ?? start); onClose(); }} /></View>
      </View>
    </Modal>
  );
}

const s = themed(() => ({
  // Савааны доод үзүүр яг голд нь таарна.
  middle: { position: 'absolute', left: 0, right: 0, bottom: '50%', alignItems: 'center' },
  pin: { width: 52, height: 52, borderRadius: 26, borderWidth: 4, borderColor: '#FFFFFF', backgroundColor: color.orange, alignItems: 'center', justifyContent: 'center' },
  stick: { width: 4, height: 18, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: color.orange },
}));
