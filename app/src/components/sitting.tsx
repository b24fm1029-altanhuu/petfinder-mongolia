import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { speciesName } from '../lib/format';
import { reportPerson, sitWhen, type Reason, type Sit } from '../lib/sits';
import { color, themed } from '../theme';
import { Badge, Button, Icon, Photo, Row, Sheet, T, Tap, toast } from './ui';

export const sitTitle = (s: Pick<Sit, 'name' | 'species'>) => s.name || speciesName[s.species];

export function SitPhoto({ sit, size }: { sit: Pick<Sit, 'photo' | 'species'>; size: number }) {
  const box = { width: size, height: size, borderRadius: 14 };
  return sit.photo ? <Photo src={sit.photo} style={box} /> : <View style={[box, s.noPhoto]}><Icon name={sit.species} size={size / 2.4} /></View>;
}

export function SitBadge({ sit }: { sit: Sit }) {
  if (sit.chosen) return <Badge label="Таныг сонгосон" />;
  if (sit.status === 'agreed') return <Badge label="Хүн сонгосон" />;
  if (sit.status === 'closed') return <Badge label="Хаагдсан" tone="orange" />;
  return sit.over ? <Badge label="Хугацаа дууссан" tone="orange" /> : <Badge label="Хүн хайж байна" />;
}

export function SitRow({ sit, badge, onPress }: { sit: Sit; badge?: boolean; onPress: () => void }) {
  return (
    <Tap accessibilityRole="button" accessibilityLabel={`${sitTitle(sit)}, ${sitWhen(sit)}`} onPress={onPress} style={s.row} pressedStyle={{ borderColor: color.accent }}>
      <SitPhoto sit={sit} size={84} />
      <View style={{ flex: 1, gap: 3 }}>
        {badge ? <SitBadge sit={sit} /> : null}
        <T v="bold" numberOfLines={1}>{sitTitle(sit)}</T>
        <Row style={{ gap: 5 }}><Icon name="calendar" size={16} tint={color.muted} /><T v="caption" style={{ flex: 1 }}>{sitWhen(sit)}</T></Row>
        <Row style={{ gap: 5 }}><Icon name="map-pin" size={16} tint={color.muted} /><T v="caption" numberOfLines={1} style={{ flex: 1 }}>{sit.district}</T></Row>
      </View>
    </Tap>
  );
}

/** Дарж тэмдэглэдэг мөр. */
export function Tick({ on, label, onPress, small }: { on: boolean; label: string; onPress: () => void; small?: boolean }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={onPress} style={[s.tick, small && { gap: 10, minHeight: 36 }]}>
      <View style={[s.box, small && { width: 24, height: 24 }, on && { backgroundColor: color.brand, borderColor: color.brand }]}>{on ? <Icon name="check" size={18} tint={color.inverse} /> : null}</View>
      <T v={small ? 'small' : 'body'} style={small ? undefined : { flex: 1 }}>{label}</T>
    </Pressable>
  );
}

const REASONS: [Reason, string][] = [['scam', 'Мөнгө нэхсэн, залилсан'], ['cruelty', 'Амьтанд муу хандсан'], ['rude', 'Доромжилсон, дарамталсан'], ['fake', 'Худал мэдээлэл'], ['other', 'Бусад']];

/** Шалтгаанаа сонгоход мэдээлээд, тэр хүнийг хаана. */
export function ReportSheet({ open, target, onClose, onDone }: { open: boolean; target: { sit: string } | { chat: string }; onClose: () => void; onDone: () => void }) {
  const [busy, setBusy] = useState<Reason | ''>('');
  async function send(why: Reason) {
    if (busy) return;
    setBusy(why);
    try {
      await reportPerson(why, target);
      toast('Мэдээллийг хүлээж авлаа. Энэ хүнийг хаасан.');
      onClose();
      onDone();
    } catch (e) {
      toast((e as Error).message, true);
    }
    setBusy('');
  }
  return (
    <Sheet open={open} onClose={onClose} title="Юу болсон бэ?">
      <T v="small">Мэдээлэхэд энэ хүн танд бичиж чадахгүй болно. Таныг мэдээлснийг түүнд хэлэхгүй.</T>
      {REASONS.map(([why, label]) => <Button key={why} label={label} kind="soft" busy={busy === why} onPress={() => send(why)} />)}
      <T v="caption">Аюул тулгарсан бол 102 руу залгаарай.</T>
    </Sheet>
  );
}

const s = themed(() => ({
  row: { flexDirection: 'row', gap: 14, alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  noPhoto: { backgroundColor: color.mint, alignItems: 'center', justifyContent: 'center' },
  tick: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48 },
  box: { width: 28, height: 28, borderRadius: 8, borderWidth: 2, borderColor: color.muted, alignItems: 'center', justifyContent: 'center' },
}));
