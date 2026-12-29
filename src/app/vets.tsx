import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MapView } from '../components/Map';
import { RadiusSheet } from '../components/Radius';
import { Screen } from '../components/Screen';
import { Badge, Chips, Empty, Icon, IconBox, Row, SearchBar, T, toast, type Tone } from '../components/ui';
import { clinics, type Clinic } from '../data/samples';
import { formatKm } from '../lib/format';
import { distanceKm, useCenter } from '../lib/geo';
import { useStore } from '../lib/store';
import { color } from '../theme';

function openState(c: Clinic): [string, Tone] {
  const hour = new Date().getHours();
  if (c.close - c.open === 24) return ['Нээлттэй', 'mint'];
  if (hour < c.open || hour >= c.close) return ['Хаалттай', 'red'];
  return hour >= c.close - 1 ? ['Удахгүй хаана', 'orange'] : ['Нээлттэй', 'mint'];
}

export default function Vets() {
  const router = useRouter();
  const { coords } = useCenter(true);
  const { radius } = useStore().settings;
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('Ойр');
  const [sheet, setSheet] = useState(false);
  const list = clinics.map((c) => ({ ...c, km: distanceKm(coords, c) })).sort((a, b) => a.km - b.km)
    .filter((c) => (tag === 'Ойр' || c.tags.includes(tag)) && `${c.name} ${c.services} ${c.district} ${c.tags.join(' ')}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Screen tab="health" title="Малын эмнэлэг" sub="Танд ойр байгаа эмнэлгүүд">
      <SearchBar value={q} onChange={setQ} placeholder="Эмнэлэг, үйлчилгээ хайх" onFilter={() => setSheet(true)} />
      <Chips options={['Ойр', '24 цаг', 'Мэс засал', 'Вакцин', 'Онлайн']} value={tag} onChange={setTag} />
      <MapView center={coords} radiusKm={radius} height={300} pins={list.map((c) => ({ id: c.id, kind: 'clinic', label: c.name, latitude: c.latitude, longitude: c.longitude, onPress: () => router.push(`/vet/${c.id}`) }))} />
      {list.map((c) => {
        const [label, tone] = openState(c);
        return (
          <Pressable key={c.id} accessibilityRole="button" onPress={() => router.push(`/vet/${c.id}`)} style={({ pressed }) => [s.card, pressed && { borderColor: color.brand }]}>
            <Row>
              <IconBox name="stethoscope" size={48} />
              <View style={{ flex: 1 }}><T v="bold">{c.name}</T><T v="small">{formatKm(c.km)} · {c.district} дүүрэг</T></View>
              <Icon name="chevron-right" />
            </Row>
            <Row style={{ gap: 8 }}><Badge label={label} tone={tone} /><T v="caption" style={{ flex: 1 }}>{c.hours} · {c.services}</T></Row>
          </Pressable>
        );
      })}
      {list.length ? null : <Empty icon="stethoscope" title="Эмнэлэг олдсонгүй" text="Хайлтаа өөрчлөөд үзээрэй." />}
      <T v="caption">Жишээ мэдээлэл. Бодит эмнэлгийг админ баталгаажуулж нэмнэ.</T>
      <Row style={s.sos}>
        <Icon name="triangle-alert" tint={color.red} />
        <View style={{ flex: 1 }}><T v="smallBold" c={color.red}>Яаралтай тусламж</T><T v="caption" c={color.text}>Хордлого, осол, амьсгаадах үед шууд залгаарай.</T></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Яаралтай залгах" onPress={() => toast('Жишээ эмнэлэг тул залгахгүй. Танил малын эмчийнхээ дугаарыг бэлэн байлгаарай.')} style={s.call}><Icon name="phone" tint={color.red} /></Pressable>
      </Row>
      <RadiusSheet open={sheet} onClose={() => setSheet(false)} />
    </Screen>
  );
}

const s = StyleSheet.create({
  card: { padding: 16, gap: 12, borderRadius: 12, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  sos: { padding: 16, borderRadius: 12, backgroundColor: color.redSoft },
  call: { width: 44, height: 44, borderRadius: 10, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' },
});
