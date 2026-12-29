import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { ageOf, dayKey, formatDate, formatKm, formatTime, subtitleOf, timeAgo, titleOf } from '../lib/format';
import { pickPhoto } from '../lib/photo';
import { setState, usePet, useStore } from '../lib/store';
import type { Report } from '../lib/types';
import { color } from '../theme';
import type { IconName } from './icons';
import { Badge, Button, Chips, FieldButton, Icon, IconButton, Note, Photo, Row, Sheet, T, toast, type Tone } from './ui';

export function ReportBadge({ report, center }: { report: Report; center?: boolean }) {
  if (report.status === 'found') return <Badge center={center} label="Эзэндээ очсон" />;
  return report.kind === 'lost' ? <Badge center={center} label="Алга болсон" tone="orange" /> : <Badge center={center} label="Олдсон" />;
}

export function ReportRow({ report, onPress, line, badge }: { report: Report; onPress: () => void; line?: string; badge?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.row, pressed && { borderColor: color.brand }]}>
      <Photo src={report.photo} style={{ width: 96, height: 96, borderRadius: 14 }} />
      <View style={{ flex: 1, gap: 3 }}>
        {badge ? <ReportBadge report={report} /> : null}
        <T v="bold" numberOfLines={1}>{titleOf(report)}</T>
        <T v="small" numberOfLines={1}>{line ?? subtitleOf(report)}</T>
        <Row style={{ gap: 5 }}><Icon name="map-pin" size={16} tint={color.muted} /><T v="caption" numberOfLines={1} style={{ flex: 1 }}>{[report.place, report.distanceKm == null ? '' : formatKm(report.distanceKm)].filter(Boolean).join(' · ')}</T></Row>
        <Row style={{ gap: 5 }}><Icon name="clock" size={16} tint={color.muted} /><T v="caption" numberOfLines={1} style={{ flex: 1 }}>{report.status === 'found' ? 'Эзэндээ очсон' : timeAgo(report.lastSeenAt).replace(/^./, (c) => c.toUpperCase())}</T></Row>
      </View>
    </Pressable>
  );
}
export const distanceLine = (r: Report) => (r.distanceKm == null ? undefined : `Танаас ${formatKm(r.distanceKm)}`);

/** Зураг дээрээ, бичвэр доороо байдаг хос баганын карт. */
export function PhotoTile({ photo, badge, tone = 'orange', title, text, onPress, gold, full }: {
  photo: string; badge: string; tone?: Tone; title: string; text: string; onPress?: () => void; gold?: boolean; full?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={!onPress} onPress={onPress}
      style={({ pressed }) => [s.tile, full && { maxWidth: '100%', flexBasis: 'auto' }, gold && { borderColor: color.orange, borderWidth: 2, padding: 7 }, pressed && { borderColor: color.brand }]}>
      <Photo close src={photo} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} />
      <View style={{ paddingHorizontal: 4, gap: 4, paddingBottom: 4 }}>
        {badge ? <Badge label={badge} tone={tone} /> : null}
        <T v="bold">{title}</T>
        <T v="caption">{text}</T>
      </View>
    </Pressable>
  );
}
export const Grid = ({ children }: { children: React.ReactNode }) => <View style={s.grid}>{children}</View>;

/** Зурсан уут: жишээ барааны зураг. */
export function Pack({ photo, tint, scale = 1 }: { photo: string; tint: string; scale?: number }) {
  return (
    <View style={{ width: 80 * scale, height: 108 * scale, borderRadius: 8 * Math.sqrt(scale), backgroundColor: tint, overflow: 'hidden', alignItems: 'center' }}>
      <View style={{ position: 'absolute', top: 6 * scale, left: 0, right: 0, height: 12 * scale, backgroundColor: 'rgba(255,255,255,0.3)' }} />
      <Photo src={photo} style={{ marginTop: 28 * scale, width: 56 * scale, height: 56 * scale, borderRadius: 28 * scale }} />
      <View style={{ marginTop: 8 * scale, width: 40 * scale, height: 4 * scale, borderRadius: 2 * scale, backgroundColor: 'rgba(255,255,255,0.8)' }} />
    </View>
  );
}

export function SponsorCard({ title = 'Өвлийн хоолны санал', text = 'Жишээ брэнд. 01.15 хүртэл', to = '/shop' }: { title?: string; text?: string; to?: '/shop' | null }) {
  const router = useRouter();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Зар: ${title}`} disabled={!to} onPress={() => to && router.push(to)} style={s.sponsor}>
      <Row style={{ gap: 8 }}><Icon name="award" size={18} tint={color.orangeText} /><T v="captionBold" c={color.orangeText}>Алтан ивээн тэтгэгч · Зар</T></Row>
      <Row style={{ gap: 16 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <T v="h2">{title}</T>
          <T v="small">{text}</T>
          <T v="smallBold" c={color.brand}>Дэлгэрэнгүй</T>
        </View>
        <Pack photo="shi" tint={color.orange} />
      </Row>
    </Pressable>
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
            style={[s.row, { gap: 12 }, p.id === pet.id && { borderColor: color.brand }]}>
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
      toast((e as Error).message);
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
            <T v="smallBold" c={color.brand}>{title}</T>
            <T v="caption" style={{ textAlign: 'center' }}>{text}</T>
          </>
        )}
        {photo ? <View style={s.photoEdit}><Icon name="camera" size={18} /><T v="smallBold" c={color.brand}>Солих</T></View> : null}
      </Pressable>
      {error ? <T v="small" c={color.red}>{error}</T> : null}
      <Sheet open={open} onClose={() => setOpen(false)} title="Зураг оруулах">
        {busy ? <ActivityIndicator color={color.brand} style={{ margin: 24 }} /> : (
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

/** Чат серверт холбогдоогүй тул холбогдох товч бүр энэ цонхыг нээнэ. */
export function ContactButton({ label, icon = 'message-circle', kind, who }: { label: string; icon?: IconName; kind?: 'primary' | 'soft' | 'plain'; who: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label={label} icon={icon} kind={kind} onPress={() => setOpen(true)} style={{ flexGrow: 1 }} />
      <ContactSheet open={open} onClose={() => setOpen(false)} who={who} />
    </>
  );
}
export function ContactSheet({ open, onClose, who }: { open: boolean; onClose: () => void; who: string }) {
  return (
    <Sheet open={open} onClose={onClose} title={who}>
      <T v="small">Апп дотор мессеж бичих боломж хараахан байхгүй.</T>
      <Button label="Ойлголоо" onPress={onClose} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 16, alignItems: 'center', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start' },
  tile: { flexGrow: 1, flexBasis: '45%', maxWidth: '48.5%', padding: 8, gap: 8, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  sponsor: { backgroundColor: color.orangeSoft, borderWidth: 1, borderColor: color.orange, borderRadius: 12, padding: 16, gap: 12 },
  photoBox: { borderWidth: 1, borderColor: color.green, borderRadius: 12, backgroundColor: color.mint, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', gap: 8 },
  photoIcon: { width: 48, height: 48, borderRadius: 10, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' },
  photoEdit: { position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: 12, height: 36, borderRadius: 8, backgroundColor: color.card },
  removePhoto: { position: 'absolute', right: 6, top: 6, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: color.card },
  day: { width: `${100 / 7}%`, height: 40, alignItems: 'center', justifyContent: 'center' },
});

/** Дугаарласан алхмууд. step хүртэлх нь хийгдсэн, step нь одоогийнх. */
export function StepList({ steps, step }: { steps: [string, string?][]; step: number }) {
  return (
    <View style={{ gap: 16 }}>
      {steps.map(([title, text], i) => {
        const on = i <= step;
        return (
          <Row key={title}>
            <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color.brand : color.mint }}>
              {i < step ? <Icon name="check" size={16} tint={color.inverse} /> : <T v="captionBold" c={on ? color.inverse : color.brand}>{i + 1}</T>}
            </View>
            <View style={{ flex: 1 }}>
              <T v="smallBold" c={on ? color.text : color.muted}>{title}</T>
              {text ? <T v="caption">{text}</T> : null}
            </View>
          </Row>
        );
      })}
    </View>
  );
}

/** Нэгээс гурван зураг. */
export function PhotosField({ photos, onChange, title, text, error }: { photos: string[]; onChange: (photos: string[]) => void; title: string; text: string; error?: string }) {
  if (!photos.length) return <PhotoField height={150} photo="" onChange={(p) => onChange([p])} title={title} text={text} error={error} />;
  return (
    <View style={{ gap: 8 }}>
      <Row style={{ gap: 8, alignItems: 'flex-start' }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ flex: 1 }}>
            {photos[i] ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`${i + 1}-р зургийг хасах`} onPress={() => onChange(photos.filter((_, k) => k !== i))}>
                <Photo src={photos[i]!} style={{ width: '100%', aspectRatio: 1, borderRadius: 12 }} />
                <View style={s.removePhoto}><Icon name="x" size={16} /></View>
              </Pressable>
            ) : i === photos.length ? <PhotoField height={104} photo="" onChange={(p) => onChange([...photos, p])} title="Нэмэх" text="" /> : null}
          </View>
        ))}
      </Row>
      <T v="caption" c={error ? color.red : undefined}>{error || `${photos.length} зураг орсон`}</T>
    </View>
  );
}
