import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Pack, SponsorCard } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Button, Card, Chips, Empty, Icon, ItemRow, Note, Row, SearchBar, Sheet, T, TextLink, toast } from '../components/ui';
import { products, shops, type Category, type Product } from '../data/samples';
import { dative, formatMoney } from '../lib/format';
import { setState, usePet, useStore } from '../lib/store';
import { color } from '../theme';

const CATS = [['all', 'Бүгд'], ['dogfood', 'Нохойн хоол'], ['catfood', 'Муурын хоол'], ['sand', 'Элс'], ['treat', 'Амттан'], ['gear', 'Хэрэгсэл']] as const;

export function addToCart(p: Product, size: string) {
  setState((s) => {
    const has = s.cart.some((x) => x.product === p.id && x.size === size);
    return { cart: has ? s.cart.map((x) => (x.product === p.id && x.size === size ? { ...x, qty: x.qty + 1 } : x)) : [...s.cart, { product: p.id, size, qty: 1 }] };
  });
  toast(`${p.name} сагсанд орлоо.`);
}
export const shopName = (p: Product) => shops.find((s) => s.id === p.shop)?.name ?? '';

export default function Shop() {
  const router = useRouter();
  const pet = usePet();
  const { cart } = useStore();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<'all' | Category>('all');
  const [shop, setShop] = useState('');
  const [sort, setSort] = useState('');
  const [sheet, setSheet] = useState(false);
  const bad = (p: Product) => Number(!!pet?.allergy && p.allergens.includes(pet.allergy));
  const list = products.filter((p) => (cat === 'all' || p.category === cat) && (!shop || p.shop === shop) && `${p.name} ${p.main} ${shopName(p)}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (sort === 'cheap' ? a.sizes[0]!.price - b.sizes[0]!.price : bad(a) - bad(b)));
  return (
    <Screen tab="none" title="Дэлгүүр" sub="3 түнш дэлгүүрийн бараа нэг дор" action={{ icon: 'shopping-cart', label: 'Сагс', dot: cart.length > 0, onPress: () => router.push('/cart') }}>
      <SearchBar value={q} onChange={setQ} placeholder="Хоол, элс, хэрэгсэл хайх" onFilter={() => setSheet(true)} />
      <Chips options={CATS} value={cat} onChange={setCat} />
      <SponsorCard to={null} />
      {pet?.allergy ? <Note icon="sparkles">{pet.allergy === 'Тахиа' ? `${pet.name} тахианд харшилтай. Тахиагүй хоолыг эхэнд гаргалаа.` : `${pet.name}: ${pet.allergy.toLowerCase()} харшилтай. Найрлагыг нь шалгаарай.`}</Note> : null}
      {shop ? <Note icon="store" right={<TextLink label="Бүгд" onPress={() => setShop('')} />}>{shops.find((s) => s.id === shop)?.name}</Note> : null}
      {list.length ? (
        <View style={s.grid}>
          {list.map((p) => (
            <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.name} onPress={() => router.push(`/product/${p.id}`)} style={({ pressed }) => [s.tile, pressed && { borderColor: color.brand }]}>
              <View style={s.pack}><Pack photo={p.photo} tint={p.tint} /></View>
              <View style={{ paddingHorizontal: 4, gap: 4, flex: 1 }}>
                <T v="smallBold">{p.name}</T>
                <T v="caption">{p.sizes[0]!.label} · {shopName(p)}</T>
                {bad(p) ? <T v="captionBold" c={color.red}>{pet!.name} харшилтай</T> : null}
                <Row style={{ gap: 4, marginTop: 'auto' }}>
                  <T v="bold" c={color.brand} style={{ flex: 1 }} numberOfLines={1} adjustsFontSizeToFit>{formatMoney(p.sizes[0]!.price)}</T>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${p.name} сагсанд нэмэх`} onPress={() => addToCart(p, p.sizes[0]!.label)} style={s.plus}><Icon name="plus" tint={color.inverse} /></Pressable>
                </Row>
              </View>
            </Pressable>
          ))}
        </View>
      ) : <Empty icon="store" title="Бараа олдсонгүй" text="Хайлт, ангиллаа өөрчлөөд үзээрэй." />}
      <Card title="Түнш дэлгүүрүүд">
        {shops.map((x) => <ItemRow key={x.id} icon="store" title={x.name} text={`Шалгасан · Хүргэлт ${formatMoney(x.fee)}`} on={shop === x.id} onPress={() => { setShop(x.id); setCat('all'); toast(`${x.name}: барааг шүүлээ.`); }} />)}
        <ItemRow icon="award" title="Дэлгүүрээ холбох" text="Түнш эсвэл ивээн тэтгэгч болох" onPress={() => router.push('/sponsor')} />
        <T v="caption">Дэлгүүр, бараа, үнэ нь жишээ.</T>
      </Card>
      <Sheet open={sheet} onClose={() => setSheet(false)} title="Эрэмбэлэх">
        <Chips options={[['', pet ? `${dative(pet.name)} тохирох нь` : 'Санал болгох'], ['cheap', 'Хямд нь эхэнд']] as const} value={sort} onChange={setSort} />
        <Button label="Болсон" icon="check" onPress={() => setSheet(false)} />
      </Sheet>
    </Screen>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { flexGrow: 1, flexBasis: '45%', maxWidth: '48.5%', padding: 8, gap: 10, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  pack: { height: 136, borderRadius: 10, backgroundColor: color.mint, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 44, height: 44, borderRadius: 8, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center' },
});
