import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { PhotoTile } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Button, Card, Icon, ItemRow, Note, T, toast } from '../components/ui';
import { boosts, sampleAds } from '../data/samples';
import { formatMoney } from '../lib/format';
import { setState, useStore } from '../lib/store';
import { adBadge } from './market';

export default function Vip() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const mine = useStore().ads.find((a) => a.id === id);
  const ad = mine ?? sampleAds[0]!;
  const [key, setKey] = useState<(typeof boosts)[number]['key']>('vip');
  const boost = boosts.find((b) => b.key === key)!;
  const leave = () => router.dismissTo('/market');
  function pay() {
    if (mine) setState((s) => ({ ads: s.ads.map((a) => (a.id === id ? { ...a, boost: key } : a)) }));
    toast(mine ? `Жишээ төлбөр: зар «${boost.name}» боллоо. Мөнгө хасагдаагүй.` : 'Эхлээд өөрийн зараа оруулна уу.');
    leave();
  }
  return (
    <Screen tab="find" title="Зараа онцлох" sub="Олон хүнд эхэнд нь харагдана" action={null}>
      <Card title="Байршуулах төрөл">
        {boosts.map((b) => (
          <ItemRow key={b.key} icon={b.icon} title={`${b.name} · ${formatMoney(b.price)}`} text={b.text} on={key === b.key} onPress={() => setKey(b.key)}
            right={<Icon name={key === b.key ? 'circle-check' : 'chevron-right'} />} />
        ))}
      </Card>
      <Card title="Ийм харагдана">
        <View style={{ width: 205 }}>
          <PhotoTile full gold={key !== 'up'} photo={ad.photo} badge={adBadge({ ...ad, boost: key })} title={ad.title} text={`${formatMoney(ad.price)} · ${ad.place}`} />
        </View>
      </Card>
      <Card title="Төлбөр"><Note icon="clock">{`${boost.name}${key === 'up' ? '' : ', 7 хоног'}: ${formatMoney(boost.price)}. Үнэ жишээ, төлбөр загварчилсан.`}</Note></Card>
      <Button label="Банкны аппаар төлөх" icon="send" onPress={pay} />
      <Button label="Үнэгүй үлдээх" kind="soft" onPress={leave} />
      <T v="caption">Бодит төлбөр хийгдэхгүй, картын мэдээлэл асуухгүй.</T>
    </Screen>
  );
}
