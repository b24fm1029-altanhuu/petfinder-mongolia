import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Grid, PhotoTile } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Chips, Empty, ItemRow, Note, TextLink } from '../components/ui';
import { sampleAds, type Ad } from '../data/samples';
import { formatMoney } from '../lib/format';
import { useStore } from '../lib/store';

const FILTERS = [['all', 'Бүгд'], ['adopt', 'Үрчлүүлэх'], ['goods', 'Бараа'], ['service', 'Үйлчилгээ'], ['sale', 'Амьтан зарах']] as const;
const RANK = { vip: 0, top: 1, up: 2, '': 3 };
const kindShort = { adopt: 'Үрчлүүлэх', foster: 'Асруулах', goods: 'Бараа', service: 'Үйлчилгээ', sale: 'Зөвшөөрөлтэй' };

export const adBadge = (ad: Ad) => [ad.boost === 'vip' ? 'VIP' : ad.boost === 'top' ? 'Онцгой' : '', ad.pending ? 'Шалгагдаж буй' : kindShort[ad.kind]].filter(Boolean).join(' · ');

export default function Market() {
  const router = useRouter();
  const { ads, saved } = useStore();
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>('all');
  const [onlySaved, setOnlySaved] = useState(false);
  const list = [...ads, ...sampleAds].filter((a) => (!onlySaved || saved.includes(a.id)) && (filter === 'all' || a.kind === filter || (filter === 'adopt' && a.kind === 'foster')))
    .sort((a, b) => RANK[a.boost] - RANK[b.boost]);
  return (
    <Screen tab="find" title="Зарууд" sub="Үрчлүүлэх, бараа, үйлчилгээ" action={{ icon: 'heart', label: 'Хадгалсан', dot: onlySaved, onPress: () => setOnlySaved(!onlySaved) }}>
      <Chips options={FILTERS} value={filter} onChange={setFilter} />
      {onlySaved ? <Note icon="heart" right={<TextLink label="Бүгд" onPress={() => setOnlySaved(false)} />}>Хадгалсан зарууд</Note> : null}
      <ItemRow icon="plus" title="Зар оруулах" text="Нийтлэх үнэгүй" onPress={() => router.push('/adopt-post')} />
      {list.length ? (
        <Grid>{list.map((a) => <PhotoTile key={a.id} gold={a.boost === 'vip' || a.boost === 'top'} photo={a.photo} badge={adBadge(a)} title={a.title} text={`${formatMoney(a.price)} · ${a.place}`} onPress={() => router.push(`/ad/${a.id}`)} />)}</Grid>
      ) : <Empty icon="megaphone" title="Зар алга" text={onlySaved ? 'Зарын хуудсан дээр «Хадгалах» дарна уу.' : 'Энэ ангилалд эхний зарыг та оруулаарай.'} />}
      <Note icon="shield-check" tone="orange">VIP, Онцгой зар төлбөртэй байршсан. Төөрсөн амьтан, яаралтай тусламжийн зар үргэлж үнэгүй. Жишээ зарууд.</Note>
    </Screen>
  );
}
