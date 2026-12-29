import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { PetSelect } from '../../components/pieces';
import { Screen } from '../../components/Screen';
import { Banner, Button, Card, Empty, Icon, ItemRow, Row, StatTile, T } from '../../components/ui';
import { ageOf, ageYears, dative } from '../../lib/format';
import { setDaily, useDaily, usePet } from '../../lib/store';
import { color } from '../../theme';

const AGES = [
  ['paw-print', 'Гөлөг', 'Бага багаар, олон удаа хооллоно', '6 сар хүртэл өдөрт 3–4 удаа, 1 нас хүртэл 2–3 удаа. Өсөлтөд зориулсан хоол сонгоно.'],
  ['dog', 'Бие гүйцсэн', 'Тогтмол цагаар 2 удаа', 'Өглөө, орой ижил цагт. Хэмжээг савлагааны зааврын дагуу жинд нь тааруулна.'],
  ['heart', 'Хөгшин', 'Амархан шингэх, хөнгөн хоол', 'Жин, шүд, бөөрийг нь эмчээр тогтмол үзүүлж, хоолыг нь зөвлөгөөгөөр сонгоно.'],
] as const;

export default function Food() {
  const router = useRouter();
  const pet = usePet();
  const day = useDaily(pet?.id);
  const [open, setOpen] = useState(-1);
  if (!pet) return <Screen tab="food" root title="AI хооллолт"><Empty icon="utensils" title="Эхлээд амьтнаа бүртгэнэ үү" text="Нас, жин, харшилд нь тохирсон хоолны төлөвлөгөө гарна."><Button label="Амьтан бүртгэх" icon="plus" onPress={() => router.push('/pet-form')} /></Empty></Screen>;

  const years = ageYears(pet);
  const times = years < 0.5 ? ['07:30', '12:30', '18:00'] : ['07:30', '18:00'];
  const names = times.length === 3 ? ['Өглөөний хоол', 'Өдрийн хоол', 'Оройн хоол'] : ['Өглөөний хоол', 'Оройн хоол'];
  const next = times.findIndex((_, i) => !day.fed[i]);
  const tip = pet.allergy === 'Тахиа' ? 'Тахианы харшилтай тул загас, хонины махтай хоол сонгоорой.'
    : pet.allergy ? `${pet.allergy}: харшилтай тул найрлагыг нь заавал шалгаарай.` : 'Насанд нь тохирсон бүрэн найрлагатай хоол сонгоорой.';

  return (
    <Screen tab="food" root title="AI хооллолт" sub={`${dative(pet.name)} тохирсон өдрийн төлөвлөгөө`}>
      <PetSelect text={`${ageOf(pet.born)} · ${pet.weight} кг · ${years > 8 ? 'тайван' : 'дунд идэвхтэй'}`} />
      <Banner icon="sparkles" title="Өнөөдрийн зөвлөмж" text={tip} action={<Button label="Тохирох хоол харах" icon="arrow-right" kind="orange" onPress={() => router.push('/food-list')} />} />
      <Card title="Өдрийн хуваарь">
        {times.map((time, i) => (
          <Pressable key={time} accessibilityRole="checkbox" accessibilityLabel={names[i]} accessibilityState={{ checked: !!day.fed[i] }} aria-checked={!!day.fed[i]}
            onPress={() => setDaily(pet.id, { fed: times.map((_, k) => (k === i ? !day.fed[k] : !!day.fed[k])) })} style={[s.meal, day.fed[i] && { backgroundColor: color.mint, borderColor: color.mint }]}>
            <Icon name={day.fed[i] ? 'circle-check' : 'clock'} tint={day.fed[i] ? color.brand : color.orangeText} />
            <View style={{ flex: 1 }}><T v="smallBold">{names[i]}</T><T v="caption">{time}</T></View>
            <T v="captionBold" c={day.fed[i] ? color.brand : i === next ? color.orangeText : color.muted}>{day.fed[i] ? 'Өгсөн' : i === next ? 'Дараагийн' : 'Хүлээгдэж буй'}</T>
          </Pressable>
        ))}
        <T v="caption">{years < 1 ? 'Өсөж буй амьтныг олон удаа, бага багаар хооллоно.' : `Бие гүйцсэн ${pet.species === 'dog' ? 'нохойг' : 'муурыг'} ихэвчлэн өдөрт 2 удаа хооллодог.`} Хэмжээг хоолны шошго, малын эмчийн зөвлөгөөгөөр тохируулна.</T>
      </Card>
      <Row style={{ alignItems: 'stretch' }}>
        <StatTile icon="utensils" value={`${times.length} удаа`} label="Өдөрт хооллох" />
        <StatTile icon="droplets" value="Цэвэр ус" label="Байнга бэлэн" />
      </Row>
      <Card title="Усны хяналт">
        <Row style={{ gap: 8 }}>
          {[1, 2, 3, 4].map((n) => (
            <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} удаа ус сольсон`} onPress={() => setDaily(pet.id, { water: day.water === n ? n - 1 : n })}
              style={[s.water, n <= day.water && { backgroundColor: color.greenSoft }]}><Icon name="droplets" tint={n <= day.water ? color.brand : color.muted} /></Pressable>
          ))}
        </Row>
        <T v="caption">{day.water ? `Өнөөдөр ${day.water} удаа ус сольсон` : 'Ус солих бүртээ дусал дээр дарна уу'}</T>
      </Card>
      <Card title="Насны ялгаа">
        {AGES.map(([icon, title, text, more], i) => (
          <View key={title} style={{ gap: 8 }}>
            <ItemRow icon={icon} title={title} text={text} on={open === i} onPress={() => setOpen(open === i ? -1 : i)} right={<Icon name={open === i ? 'chevron-down' : 'chevron-right'} />} />
            {open === i ? <T v="small" style={{ paddingHorizontal: 12 }}>{more}</T> : null}
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const s = StyleSheet.create({
  meal: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, minHeight: 60, borderRadius: 8, borderWidth: 1, borderColor: color.line },
  water: { flex: 1, height: 44, borderRadius: 8, backgroundColor: color.page, alignItems: 'center', justifyContent: 'center' },
});
