import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Pack } from '../../components/pieces';
import { Screen } from '../../components/Screen';
import { Button, Card, Chips, Empty, Icon, ItemRow, Note, Row, T, toast } from '../../components/ui';
import { products } from '../../data/samples';
import { dative, formatMoney } from '../../lib/format';
import { usePet, useStore } from '../../lib/store';
import { color } from '../../theme';
import { addToCart, shopName } from '../shop';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const pet = usePet();
  const { cart, user } = useStore();
  const p = products.find((x) => x.id === id);
  const [size, setSize] = useState(p?.sizes[0]?.label ?? '');
  if (!p) return <Screen tab="none" title="Бүтээгдэхүүн"><Empty icon="store" title="Бараа олдсонгүй" text="Дэлгүүр рүү буцна уу." /></Screen>;
  const price = p.sizes.find((x) => x.label === size)!.price;
  const eaten = p.category === 'dogfood' || p.category === 'catfood' || p.category === 'treat';
  const wrong = pet && ((p.category === 'dogfood' && pet.species === 'cat') || (p.category === 'catfood' && pet.species === 'dog'));
  const allergic = pet?.allergy && p.allergens.includes(pet.allergy);
  return (
    <Screen tab="none" title="Бүтээгдэхүүн" sub={p.name} action={{ icon: 'shopping-cart', label: 'Сагс', dot: cart.length > 0, onPress: () => router.push('/cart') }}>
      <View style={{ height: 300, borderRadius: 14, backgroundColor: color.mint, alignItems: 'center', justifyContent: 'center' }}><Pack photo={p.photo} tint={p.tint} scale={2.1} /></View>
      <Card>
        <Row><T v="h1" c={color.brand} style={{ flex: 1 }}>{formatMoney(price)}</T><Icon name="badge-check" size={18} /><T v="smallBold">{shopName(p)}</T></Row>
        <Chips options={p.sizes.map((x) => x.label)} value={size} onChange={setSize} />
        {pet && eaten ? (
          allergic ? <Note icon="triangle-alert" tone="red">{dative(pet.name)} тохирохгүй. {pet.allergy} орсон.</Note>
            : wrong ? <Note icon="triangle-alert" tone="orange">{pet.name} {pet.species === 'dog' ? 'нохой' : 'муур'} тул өөр хоол сонгоорой.</Note>
              : <Note icon="circle-check">{dative(pet.name)} тохирно.{pet.allergy ? ` ${pet.allergy} ороогүй.` : ''}</Note>
        ) : null}
      </Card>
      <Card title="Савлагаан дээрх мэдээлэл">
        {[[eaten ? 'Үндсэн орц' : 'Материал', p.main], ...p.facts].map(([k, v]) => <Row key={k}><T v="small">{k}</T><T v="smallBold" style={{ flex: 1, textAlign: 'right' }}>{v}</T></Row>)}
        {eaten ? <T v="caption">Хэмжээг савлагааны зааврын дагуу өгнө. Эмчилгээний хоолыг малын эмчийн зөвлөгөөгөөр сонгоно.</T> : null}
      </Card>
      <Card title="Хүргэлт">
        <ItemRow icon="truck" title="Маргааш 18:00–21:00" text={`${user?.district || 'Хан-Уул'} дүүрэг`} onPress={() => router.push('/cart')} />
        <ItemRow icon="shield-check" title="Буцаах нөхцөл" text="Задлаагүй бол 7 хоногт" onPress={() => toast('Задлаагүй барааг 7 хоногт буцаана. Жишээ нөхцөл.')} />
      </Card>
      <Button label="Сагсанд нэмэх" icon="shopping-cart" onPress={() => addToCart(p, size)} />
      <Button label="PET AI-аас асуух" icon="sparkles" kind="soft" onPress={() => router.push({ pathname: '/chat', params: { q: 'Ямар хоол тохирох вэ?' } })} />
      <T v="caption">Жишээ бараа, жишээ үнэ.</T>
    </Screen>
  );
}
