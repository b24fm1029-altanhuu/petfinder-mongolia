import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Pack } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Button, Card, Empty, Field, Icon, Input, Note, Row, Select, Sheet, T, toast } from '../components/ui';
import { products, shops } from '../data/samples';
import { formatMoney } from '../lib/format';
import { addEvent, setState, useStore } from '../lib/store';
import { color } from '../theme';

const SLOTS = ['Маргааш 18:00–21:00', 'Маргааш 10:00–13:00', 'Нөгөөдөр 18:00–21:00'].map((x) => [x, x] as const);

export default function Cart() {
  const router = useRouter();
  const { cart, user } = useStore();
  const [address, setAddress] = useState(user?.district ? `${user.district} дүүрэг` : '');
  const [slot, setSlot] = useState(SLOTS[0]![0]);
  const [done, setDone] = useState('');
  const lines = cart.flatMap((l) => {
    const p = products.find((x) => x.id === l.product);
    const size = p?.sizes.find((x) => x.label === l.size);
    return p && size ? [{ ...l, p, sum: size.price * l.qty }] : [];
  });
  const goods = lines.reduce((n, l) => n + l.sum, 0);
  const fee = [...new Set(lines.map((l) => l.p.shop))].reduce((n, id) => n + (shops.find((s) => s.id === id)?.fee ?? 0), 0);
  const change = (product: string, size: string, by: number) =>
    setState((s) => ({ cart: s.cart.map((l) => (l.product === product && l.size === size ? { ...l, qty: l.qty + by } : l)).filter((l) => l.qty > 0) }));
  function order() {
    if (address.trim().length < 5) return toast('Хүргүүлэх хаягаа бичнэ үү.');
    const total = formatMoney(goods + fee);
    addEvent({ icon: 'package', title: 'Жишээ захиалга бүртгэлээ', text: `${total} · ${slot}`, to: '/shop' });
    setDone(total);
  }
  const close = () => { setDone(''); setState({ cart: [] }); router.dismissTo('/shop'); };

  return (
    <Screen tab="none" title="Сагс" sub={`${lines.reduce((n, l) => n + l.qty, 0)} бараа`} action={{ icon: 'store', label: 'Дэлгүүр', onPress: () => router.dismissTo('/shop') }}>
      {lines.length ? (
        <>
          <Card title="Бараа">
            {lines.map((l) => (
              <Row key={l.product + l.size}>
                <View style={s.thumb}><Pack photo={l.p.photo} tint={l.p.tint} scale={0.52} /></View>
                <View style={{ flex: 1 }}><T v="smallBold">{l.p.name}</T><T v="caption">{l.size} · {formatMoney(l.sum)}</T></View>
                <View style={s.stepper}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${l.p.name} хасах`} hitSlop={6} onPress={() => change(l.product, l.size, -1)} style={s.step}><Icon name="minus" size={18} tint={color.text} /></Pressable>
                  <T v="smallBold">{l.qty}</T>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${l.p.name} нэмэх`} hitSlop={6} onPress={() => change(l.product, l.size, 1)} style={s.step}><Icon name="plus" size={18} tint={color.text} /></Pressable>
                </View>
              </Row>
            ))}
          </Card>
          <Card title="Хүргэлтийн мэдээлэл">
            <Field label="Хаяг"><Input icon="map-pin" value={address} onChangeText={setAddress} placeholder="Зайсан, Хан-Уул дүүрэг" /></Field>
            <Field label="Хүргэх цаг"><Select title="Хүргэх цаг" options={SLOTS} value={slot} onChange={setSlot} /></Field>
          </Card>
          <Card title="Төлөх дүн">
            <Row><T v="small" style={{ flex: 1 }}>Бараа</T><T v="smallBold">{formatMoney(goods)}</T></Row>
            <Row><T v="small" style={{ flex: 1 }}>Хүргэлт</T><T v="smallBold">{formatMoney(fee)}</T></Row>
            <Row><T v="bold" style={{ flex: 1 }}>Нийт</T><T v="h2" c={color.brand}>{formatMoney(goods + fee)}</T></Row>
            <Note icon="shield-check">Төлбөр хараахан холбогдоогүй. Мөнгө хасагдахгүй, картын мэдээлэл асуухгүй.</Note>
            <Button label="Захиалга өгөх" icon="circle-check" onPress={order} />
          </Card>
        </>
      ) : <Empty icon="shopping-cart" title="Сагс хоосон байна" text="Дэлгүүрээс бараагаа сонгоорой."><Button label="Дэлгүүр үзэх" icon="store" kind="soft" onPress={() => router.dismissTo('/shop')} /></Empty>}
      <Sheet open={!!done} onClose={close} title="Жишээ захиалга">
        <T v="bold">{done} · {slot}</T>
        <Note>Дэлгүүр, төлбөр холбогдоогүй тул бодит захиалга үүсээгүй, мөнгө хасагдаагүй.</Note>
        <Button label="Ойлголоо" onPress={close} />
      </Sheet>
    </Screen>
  );
}

const s = StyleSheet.create({
  thumb: { width: 64, height: 72, borderRadius: 10, backgroundColor: color.mint, alignItems: 'center', justifyContent: 'center' },
  stepper: { height: 46, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: color.line, borderRadius: 10, paddingHorizontal: 6 },
  step: { width: 32, height: 44, alignItems: 'center', justifyContent: 'center' },
});
