import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DateField, PetSelect } from '../../components/pieces';
import { Screen } from '../../components/Screen';
import { Button, Card, Chips, Empty, Field, Icon, Input, ItemRow, Photo, Row, Sheet, StatTile, T, TextLink, toast } from '../../components/ui';
import { ageOf, daysFromNow, formatDate, speciesName } from '../../lib/format';
import { setState, usePet, useStore } from '../../lib/store';
import type { Pet } from '../../lib/types';
import { color } from '../../theme';

const KINDS = [['visit', 'Үзлэг'], ['vaccine', 'Вакцин'], ['pill', 'Туулгалт']] as const;
const savePet = (pet: Pet) => setState((s) => ({ pets: s.pets.map((p) => (p.id === pet.id ? pet : p)) }));

export function Status({ petId }: { petId: string }) {
  const { symptom } = useStore();
  const watch = symptom?.petId === petId && symptom.result.lv > 1;
  return (
    <View style={[s.status, watch && { backgroundColor: color.orangeSoft }]}>
      <Icon name={watch ? 'triangle-alert' : 'circle-check'} size={18} tint={watch ? color.orangeText : color.brand} />
      <T v="smallBold" c={watch ? color.orangeText : color.brand}>{watch ? 'Анхаарах' : 'Хэвийн'}</T>
    </View>
  );
}

export default function Pets() {
  const router = useRouter();
  const pet = usePet();
  const { pets } = useStore();
  const [sheet, setSheet] = useState<'' | 'record' | 'delete'>('');
  if (!pet) {
    return (
      <Screen tab="pets" root title="Миний амьтад" sub="Бүртгэл, вакцин, эмчилгээний түүх">
        <Empty icon="paw-print" title="Бүртгэлтэй амьтан алга" text="Амьтнаа бүртгэвэл вакцины сануулга, хоолны зөвлөгөө авна.">
          <Button label="Амьтан бүртгэх" icon="plus" onPress={() => router.push('/pet-form')} />
        </Empty>
      </Screen>
    );
  }
  const max = Math.max(...pet.weights.map((w) => w.kg));
  const min = Math.min(...pet.weights.map((w) => w.kg));
  const base = min - Math.max((max - min) * 1.4, max * 0.05); // ялгаа нь харагдахаар суурийг дээшлүүлнэ
  const lastVisit = [...pet.visits].sort((a, b) => b.date.localeCompare(a.date))[0];

  return (
    <Screen tab="pets" root title={pet.name} sub={[pet.breed || speciesName[pet.species], pet.sex, ageOf(pet.born)].join(' · ')}
      action={{ icon: 'square-pen', label: 'Бүртгэл засах', onPress: () => router.push(`/pet-form?id=${pet.id}`) }}>
      <Photo src={pet.photo} style={{ width: '100%', height: 230, borderRadius: 24 }} label={pet.name} />
      {pets.length > 1 ? <PetSelect /> : null}
      <Row style={{ alignItems: 'stretch' }}>
        <StatTile icon="weight" value={`${pet.weight} кг`} label="Жин" />
        <StatTile icon="calendar" value={ageOf(pet.born)} label="Нас" />
        <StatTile icon="triangle-alert" value={pet.allergy || 'Байхгүй'} label="Харшил" />
      </Row>
      <Card title="Жингийн өөрчлөлт">
        <Row style={{ alignItems: 'flex-end', gap: 8 }}>
          {pet.weights.map((w, i) => {
            const last = i === pet.weights.length - 1;
            return (
              <View key={i} style={{ flex: 1, maxWidth: 80, gap: 6 }}>
                <T v="captionBold" c={last ? color.brand : color.muted}>{w.kg}</T>
                <View style={{ height: Math.max(16, ((w.kg - base) / (max - base)) * 88), borderRadius: 6, backgroundColor: last ? color.brand : color.greenSoft }} />
                <T v="caption">{w.month}-р</T>
              </View>
            );
          })}
        </Row>
        <T v="caption">{pet.weights.length > 1 ? `Сүүлийн ${pet.weights.length} бүртгэл, кг-аар` : 'Бүртгэл засахад жингийн өөрчлөлт энд нэмэгдэнэ.'}</T>
      </Card>
      <View style={s.statusCard}>
        <View style={{ flex: 1 }}>
          <T v="smallBold">Ерөнхий төлөв</T>
          <T v="caption">{lastVisit ? `Сүүлд ${formatDate(lastVisit.date)}-нд үзүүлсэн` : 'Үзлэг бүртгээгүй'}</T>
        </View>
        <Status petId={pet.id} />
      </View>
      <Card title="Вакцин, туулгалт" right={<TextLink label="Нэмэх" arrow onPress={() => setSheet('record')} />}>
        {pet.vaccines.map((v, i) => (
          <ItemRow key={i} icon={v.kind === 'pill' ? 'pill' : 'syringe'} title={v.name} text={v.next ? `${formatDate(v.next)} · дараагийн` : `${formatDate(v.date)} · хийгдсэн`} />
        ))}
        {pet.vaccines.length ? null : <T v="small">Бүртгэл алга.</T>}
      </Card>
      <Card title="Эмчилгээний түүх" right={<TextLink label="Нэмэх" arrow onPress={() => setSheet('record')} />}>
        {pet.visits.map((v, i) => <ItemRow key={i} icon={i ? 'file-text' : 'stethoscope'} title={v.name} text={formatDate(v.date)} />)}
        {pet.visits.length ? null : <T v="small">Бүртгэл алга.</T>}
      </Card>
      <Button label="Хоолны зөвлөгөө авах" icon="utensils" onPress={() => router.navigate('/food')} />
      <Button label="Төөрсөн гэж мэдэгдэх" icon="flag" kind="soft" onPress={() => router.push(`/report?kind=lost&pet=${pet.id}`)} />
      <Row style={{ justifyContent: 'center' }}>
        <Button label="Амьтан нэмэх" icon="plus" kind="plain" onPress={() => router.push('/pet-form')} />
        <Button label="Устгах" icon="trash-2" kind="plain" onPress={() => setSheet('delete')} />
      </Row>
      <RecordSheet key={`${pet.id}${sheet}`} open={sheet === 'record'} pet={pet} onClose={() => setSheet('')} />
      <Sheet open={sheet === 'delete'} onClose={() => setSheet('')} title={`${pet.name}: бүртгэл устгах уу?`}>
        <T v="small">Вакцин, жин, эмчилгээний түүх нь хамт устана. Буцаах боломжгүй.</T>
        <Button label="Устгах" icon="trash-2" onPress={() => { setSheet(''); setState((st) => ({ pets: st.pets.filter((p) => p.id !== pet.id), petId: '' })); toast('Бүртгэлийг устгалаа.'); }} />
        <Button label="Болих" kind="plain" onPress={() => setSheet('')} />
      </Sheet>
    </Screen>
  );
}

function RecordSheet({ open, pet, onClose }: { open: boolean; pet: Pet; onClose: () => void }) {
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>('visit');
  const [name, setName] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString());
  const [next, setNext] = useState(() => daysFromNow(365));
  function save() {
    const label = name.trim() || (kind === 'pill' ? 'Туулгалт' : '');
    if (!label) return toast('Нэрийг бичнэ үү.');
    savePet(kind === 'visit' ? { ...pet, visits: [{ name: label, date }, ...pet.visits] } : { ...pet, vaccines: [...pet.vaccines, { name: label, date, next, kind }] });
    onClose();
    toast('Бүртгэлд нэмлээ.');
  }
  return (
    <Sheet open={open} onClose={onClose} title="Бүртгэл нэмэх">
      <Chips options={KINDS} value={kind} onChange={(k) => { setKind(k); setNext(daysFromNow(k === 'pill' ? 90 : 365)); }} />
      <Field label="Нэр"><Input icon="file-text" value={name} onChangeText={setName} placeholder={kind === 'visit' ? 'Урьдчилан сэргийлэх үзлэг' : kind === 'pill' ? 'Туулгалт' : 'Галзуугийн вакцин'} /></Field>
      <Field label="Хийлгэсэн огноо"><DateField title="Хийлгэсэн огноо" value={date} onChange={setDate} past /></Field>
      {kind === 'visit' ? null : <Field label="Дараагийн огноо"><DateField title="Дараагийн огноо" value={next} onChange={setNext} /></Field>}
      <Button label="Хадгалах" icon="check" onPress={save} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  status: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, height: 36, borderRadius: 8, backgroundColor: color.mint },
  statusCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
});
