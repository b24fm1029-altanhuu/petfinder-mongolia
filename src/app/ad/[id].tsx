import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share } from 'react-native';
import { ContactButton } from '../../components/pieces';
import { Screen, useBack } from '../../components/Screen';
import { Badge, Button, Card, Empty, Note, Photo, Row, T, toast } from '../../components/ui';
import { adKindName, sampleAds } from '../../data/samples';
import { formatMoney, timeAgo } from '../../lib/format';
import { setState, toggle, useStore } from '../../lib/store';
import { color } from '../../theme';
import { adBadge } from '../market';

export default function AdDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const goBack = useBack();
  const { ads, saved } = useStore();
  const ad = [...ads, ...sampleAds].find((a) => a.id === id);
  const [shown, setShown] = useState(0);
  if (!ad) return <Screen tab="find" title="Зар"><Empty icon="megaphone" title="Зар олдсонгүй" text="Устсан байж магадгүй." /></Screen>;
  const photos = ad.photos ?? [ad.photo];
  return (
    <Screen tab="find" title={ad.title} sub={`${adKindName[ad.kind]} · ${ad.place}`}
      action={{ icon: 'share-2', label: 'Хуваалцах', onPress: () => { Share.share({ message: `${ad.mine ? '' : '[ЖИШЭЭ] '}${ad.title}. ${formatMoney(ad.price)}, ${ad.place}. ${ad.about}` }).catch(() => toast('Энэ төхөөрөмж дээр хуваалцах боломжгүй байна.')); } }}>
      <Photo src={photos[shown] ?? ad.photo} style={{ width: '100%', aspectRatio: 350 / 300, borderRadius: 24 }} label={ad.title} />
      {photos.length > 1 ? (
        <Row style={{ gap: 8 }}>{photos.map((p, i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${i + 1}-р зураг`} onPress={() => setShown(i)}><Photo src={p} style={{ width: 64, height: 64, borderRadius: 12, borderWidth: 2, borderColor: i === shown ? color.brand : color.line }} /></Pressable>)}</Row>
      ) : null}
      <Card>
        <Row><T v="h1" c={color.brand} style={{ flex: 1 }}>{formatMoney(ad.price)}</T><Badge center label={adBadge(ad)} tone="orange" /></Row>
        <T c="#5D6963">{ad.about || 'Тайлбар бичээгүй байна.'}</T>
        <T v="caption">{timeAgo(ad.at)} · {ad.place} дүүрэг</T>
      </Card>
      {ad.pending ? <Note icon="clock" tone="orange">Зөвшөөрлийг шалгасны дараа нийтэлнэ. Шалгах админ хараахан холбогдоогүй.</Note> : null}
      {ad.mine ? (
        <>
          <Button label="Зараа онцлох" icon="award" onPress={() => router.push(`/vip?id=${id}`)} />
          <Button label="Зар устгах" icon="trash-2" kind="plain" onPress={() => { goBack(); setState((s) => ({ ads: s.ads.filter((a) => a.id !== id) })); toast('Зарыг устгалаа.'); }} />
        </>
      ) : (
        <>
          {ad.adoptId ? <Button label="Амьтантай танилцах" icon="heart" onPress={() => router.push(`/adopt/${ad.adoptId}`)} /> : null}
          <ContactButton label="Холбогдох" who="Зар оруулсан хүн" kind={ad.adoptId ? 'soft' : 'primary'} />
          <Button label={saved.includes(id) ? 'Хадгалснаас хасах' : 'Хадгалах'} icon="bookmark" kind="plain" onPress={() => setState((s) => ({ saved: toggle(s.saved, id) }))} />
          <T v="caption">Зохиомол жишээ зар.</T>
        </>
      )}
    </Screen>
  );
}
