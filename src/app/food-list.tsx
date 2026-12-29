import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, Card, Chips, ItemRow, Note, SectionTitle, T, type Tone } from '../components/ui';
import type { IconName } from '../components/icons';
import { foods } from '../data/samples';
import { usePet } from '../lib/store';
import { color } from '../theme';

const GROUPS: { key: 'ok' | 'little' | 'no'; title: string; label: string; icon: IconName; tone: Tone; tint: string }[] = [
  { key: 'ok', title: 'Санал болгох', label: 'Болно', icon: 'circle-check', tone: 'mint', tint: color.brand },
  { key: 'little', title: 'Багаар өгөх', label: 'Багаар', icon: 'triangle-alert', tone: 'orange', tint: color.orangeText },
  { key: 'no', title: 'Огт болохгүй', label: 'Болохгүй', icon: 'x', tone: 'red', tint: color.red },
];

export default function FoodList() {
  const router = useRouter();
  const pet = usePet();
  const [filter, setFilter] = useState<'all' | 'ok' | 'little' | 'no'>('all');
  const list = foods.map((f) => (pet?.allergy && f.allergen === pet.allergy ? { ...f, group: 'no' as const, note: `${pet.name} харшилтай` } : f));
  const chicken = pet?.allergy === 'Тахиа';
  return (
    <Screen tab="food" title="Тохирох хоол" sub={pet ? `${pet.name} · ${pet.allergy ? (chicken ? 'тахианы харшилтай' : `харшил: ${pet.allergy.toLowerCase()}`) : 'харшилгүй'}` : 'Нохой, муурын хоол'}>
      {pet?.allergy ? <Note icon="triangle-alert" tone="orange">{chicken ? 'Тахиатай бүтээгдэхүүнээс зайлсхийнэ үү.' : `Харшилтай зүйл: ${pet.allergy.toLowerCase()}.`} Хоолны найрлагыг заавал шалгаарай.</Note> : null}
      <Chips options={[['all', 'Бүгд'], ['ok', 'Болно'], ['little', 'Багаар'], ['no', 'Болохгүй']] as const} value={filter} onChange={setFilter} />
      {GROUPS.filter((g) => filter === 'all' || filter === g.key).map((g) => (
        <View key={g.key} style={{ gap: 16 }}>
          <SectionTitle title={g.title} />
          {list.filter((f) => f.group === g.key).map((f) => <ItemRow key={f.name} icon={g.icon} tone={g.tone} title={f.name} text={f.note} right={<T v="captionBold" c={g.tint}>{g.label}</T>} />)}
        </View>
      ))}
      <Card title="Буруу зүйл идсэн үү?">
        <T v="small">Шинж тэмдэг илрэхийг хүлээлгүй малын эмчид хандаарай.</T>
        <Button label="Яаралтай эмнэлэг олох" icon="stethoscope" onPress={() => router.push('/vets')} />
        <Button label="AI-аас асуух" icon="sparkles" kind="plain" onPress={() => router.push('/chat')} />
      </Card>
    </Screen>
  );
}
