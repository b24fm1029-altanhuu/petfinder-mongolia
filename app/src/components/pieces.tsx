import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { ageOf, dayKey, formatDate, formatKm, formatTime, speciesName, subtitleOf, timeAgo, titleOf } from '../lib/format';
import { pickPhoto } from '../lib/photo';
import { setState, usePet, useStore } from '../lib/store';
import type { Reunited } from '../lib/reports';
import type { Report } from '../lib/types';
import { color, themed } from '../theme';
import { Badge, Button, Chips, FieldButton, Icon, IconButton, Photo, Row, Sheet, T, Tap, toast } from './ui';

export function ReportBadge({ report, center }: { report: Report; center?: boolean }) {
  if (report.closed) return <Badge center={center} label="Эзэндээ очсон" />;
  return report.kind === 'lost' ? <Badge center={center} label="Алга болсон" tone="orange" /> : <Badge center={center} label="Олдсон" />;
}

export function ReportRow({ report, onPress, line, badge }: { report: Report; onPress: () => void; line?: string; badge?: boolean }) {
  return (
    <Tap accessibilityRole="button" onPress={onPress} style={s.row} pressedStyle={{ borderColor: color.accent }}>
      <Photo src={report.photo} style={{ width: 96, height: 96, borderRadius: 14 }} />
      <View style={{ flex: 1, gap: 3 }}>
        {badge ? <ReportBadge report={report} /> : null}
        <T v="bold" numberOfLines={1}>{titleOf(report)}</T>
        <T v="small" numberOfLines={1}>{line ?? subtitleOf(report)}</T>
        <Row style={{ gap: 5 }}><Icon name="map-pin" size={16} tint={color.muted} /><T v="caption" numberOfLines={1} style={{ flex: 1 }}>{[report.place, report.distanceKm == null ? '' : formatKm(report.distanceKm)].filter(Boolean).join(' · ')}</T></Row>
        <Row style={{ gap: 5 }}><Icon name="clock" size={16} tint={color.muted} /><T v="caption" numberOfLines={1} style={{ flex: 1 }}>{report.closed ? 'Эзэндээ очсон' : timeAgo(report.lastSeenAt).replace(/^./, (c) => c.toUpperCase())}</T></Row>
      </View>
    </Tap>
  );
}

/** Эзэндээ очсон амьтны зурагтай карт. */
export function HomePet({ pet }: { pet: Reunited }) {
  return (
    <View style={s.home}>
      <Photo src={pet.photo} style={{ width: '100%', aspectRatio: 1 }} label={pet.name || speciesName[pet.species]} />
      <View style={s.homeHeart}><Icon name="heart" size={16} tint={color.onOrange} /></View>
      <View style={{ padding: 12 }}>
        <T v="bold" numberOfLines={1}>{pet.name || pet.breed || speciesName[pet.species]}</T>
        <T v="caption" numberOfLines={1}>{timeAgo(pet.closedAt).replace(/^./, (c) => c.toUpperCase())}</T>
      </View>
    </View>
  );
}

/** Идэвхтэй амьтнаа солих мөр. */
export function PetSelect({ text }: { text?: string }) {
  const { pets } = useStore();
  const pet = usePet();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  if (!pet) return null;
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Амьтан солих" onPress={() => setOpen(true)} style={[s.row, { gap: 12, borderRadius: 14 }]}>
        <Photo src={pet.photo} style={{ width: 48, height: 48, borderRadius: 12 }} />
        <View style={{ flex: 1 }}>
          <T v="bold">{pet.name}</T>
          <T v="caption">{text ?? `${ageOf(pet.born)} · ${pet.weight} кг`}</T>
        </View>
        <Icon name="chevron-down" tint={color.muted} />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title="Амьтнаа сонгох">
        {pets.map((p) => (
          <Pressable key={p.id} accessibilityRole="button" onPress={() => { setState({ petId: p.id }); setOpen(false); }}
            style={[s.row, { gap: 12 }, p.id === pet.id && { borderColor: color.accent }]}>
            <Photo src={p.photo} style={{ width: 48, height: 48, borderRadius: 12 }} />
            <View style={{ flex: 1 }}><T v="bold">{p.name}</T><T v="caption">{p.breed}</T></View>
            {p.id === pet.id ? <Icon name="check" /> : null}
          </Pressable>
        ))}
        <Button label="Амьтан нэмэх" icon="plus" kind="soft" onPress={() => { setOpen(false); router.push('/pet-form'); }} />
      </Sheet>
    </>
  );
}

/** Камер эсвэл зургийн сангаас зураг оруулах талбай. */
export function PhotoField({ photo, onChange, title, text, error, height = 170 }: {
  photo: string; onChange: (photo: string) => void; title: string; text: string; error?: string; height?: number;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  async function choose(from: 'camera' | 'library') {
    setBusy(true);
    try {
      const picked = await pickPhoto(from);
      if (picked) onChange(picked);
    } catch (e) {
      toast((e as Error).message, true);
    }
    setBusy(false);
    setOpen(false);
  }
  return (
    <View style={{ gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={() => setOpen(true)}
        style={[s.photoBox, { height: photo ? 240 : height }, !!error && { borderColor: color.red }]}>
        {photo ? <Photo src={photo} style={{ width: '100%', height: '100%' }} label="Сонгосон зураг" /> : (
          <>
            <View style={s.photoIcon}><Icon name="camera" size={24} /></View>
            <T v="smallBold" c={color.accent}>{title}</T>
            <T v="caption" style={{ textAlign: 'center' }}>{text}</T>
          </>
        )}
        {photo ? <View style={s.photoEdit}><Icon name="camera" size={18} /><T v="smallBold" c={color.accent}>Солих</T></View> : null}
      </Pressable>
      {error ? <T v="small" c={color.red}>{error}</T> : null}
      <Sheet open={open} onClose={() => setOpen(false)} title="Зураг оруулах">
        {busy ? <ActivityIndicator color={color.accent} style={{ margin: 24 }} /> : (
          <>
            <Button label="Зураг авах" icon="camera" onPress={() => choose('camera')} />
            <Button label="Зургийн сангаас сонгох" icon="image" kind="soft" onPress={() => choose('library')} />
          </>
        )}
      </Sheet>
    </View>
  );
}

const WEEK = ['Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя', 'Ня'];
const HOURS = ['06:00', '09:00', '12:00', '15:00', '18:00', '21:00'] as const;

/** Огноо сонгох календарь. time=true бол цагийг нь бас сонгоно. */
export function DateField({ value, onChange, title, time, past }: { value: string; onChange: (iso: string) => void; title: string; time?: boolean; past?: boolean }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(new Date(value));
  const chosen = new Date(value);
  const y = month.getFullYear();
  const m = month.getMonth();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  const set = (d: Date) => onChange(new Date(past ? Math.min(d.getTime(), Date.now()) : d.getTime()).toISOString());
  const move = (n: number) => setMonth(new Date(y, m + n, 1));
  return (
    <>
      <FieldButton label={title} icon="calendar" text={formatDate(value) + (time ? `, ${formatTime(value)}` : '')} onPress={() => { setMonth(new Date(value)); setOpen(true); }} />
      <Sheet open={open} onClose={() => setOpen(false)} title={title}>
        <Row style={{ gap: 8 }}>
          <IconButton name="chevron-left" label="Өмнөх сар" onPress={() => move(-1)} />
          <T v="bold" style={{ flex: 1, textAlign: 'center' }}>{y} оны {m + 1}-р сар</T>
          <IconButton name="chevron-right" label="Дараагийн сар" onPress={() => move(1)} />
        </Row>
        {time ? null : (
          <Row style={{ justifyContent: 'center', gap: 8 }}>
            <Button label="Өмнөх жил" kind="plain" onPress={() => move(-12)} /><Button label="Дараа жил" kind="plain" onPress={() => move(12)} />
          </Row>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {WEEK.map((w) => <View key={w} style={s.day}><T v="caption">{w}</T></View>)}
          {Array.from({ length: lead }, (_, i) => <View key={`b${i}`} style={s.day} />)}
          {Array.from({ length: days }, (_, i) => {
            const d = new Date(y, m, i + 1, chosen.getHours(), chosen.getMinutes());
            const on = dayKey(d) === dayKey(chosen);
            const off = past && new Date(y, m, i + 1) > new Date();
            return (
              <Pressable key={i} accessibilityRole="button" accessibilityLabel={formatDate(d.toISOString())} disabled={off} onPress={() => set(d)}
                style={[s.day, on && { backgroundColor: color.brand, borderRadius: 10 }, off && { opacity: 0.3 }]}>
                <T v="smallBold" c={on ? color.inverse : color.text}>{i + 1}</T>
              </Pressable>
            );
          })}
        </View>
        {time ? (
          <Chips options={HOURS} value={formatTime(value) as (typeof HOURS)[number]} onChange={(h) => { const d = new Date(value); d.setHours(Number(h.slice(0, 2)), 0, 0, 0); set(d); }} />
        ) : null}
        <Button label="Сонгох" icon="check" onPress={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

const s = themed(() => ({
  row: { flexDirection: 'row', gap: 16, alignItems: 'center', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  photoBox: { borderWidth: 1, borderColor: color.green, borderRadius: 12, backgroundColor: color.mint, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', gap: 8 },
  home: { borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.card, overflow: 'hidden' },
  homeHeart: { position: 'absolute', right: 8, top: 8, width: 32, height: 32, borderRadius: 16, backgroundColor: color.orange, alignItems: 'center', justifyContent: 'center' },
  photoIcon: { width: 48, height: 48, borderRadius: 10, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' },
  photoEdit: { position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: 12, height: 36, borderRadius: 8, backgroundColor: color.card },
  day: { width: `${100 / 7}%`, height: 40, alignItems: 'center', justifyContent: 'center' },
}));
