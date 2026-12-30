import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import type { IconName } from '../../components/icons';
import { DateField } from '../../components/pieces';
import { Screen } from '../../components/Screen';
import { Button, Card, Chips, Empty, Field, Icon, IconButton, Input, ItemRow, Photo, Row, Sheet, T, TextLink, toast } from '../../components/ui';
import { ageOf, daysFromNow, daysLeft, formatDate, speciesName } from '../../lib/format';
import { askReminders, remindersOn, supported } from '../../lib/reminders';
import { getState, setState, usePet, useStore } from '../../lib/store';
import type { Pet } from '../../lib/types';
import { ageWeeks, isDue, PRESETS } from '../../lib/vaccines';
import { color, themed, useTheme } from '../../theme';

/** Дараагийн өдрийн түргэн сонголт, хоногоор. */
const NEXT = [['28', '4 долоо хоног'], ['90', '3 сар'], ['365', '1 жил'], ['1095', '3 жил']] as const;
const savePet = (pet: Pet) => setState((s) => ({ pets: s.pets.map((p) => (p.id === pet.id ? pet : p)) }));

export default function Pets() {
  useTheme();
  const router = useRouter();
  const pet = usePet();
  const { pets } = useStore();
  const [sheet, setSheet] = useState<'' | 'vaccine' | 'visit' | 'delete'>('');
  const [again, setAgain] = useState(-1);
  const [drop, setDrop] = useState(-1);
  const [needsOk, setNeedsOk] = useState(false);
  useEffect(() => { if (Platform.OS !== 'web') remindersOn().then((on) => setNeedsOk(!on), () => {}); }, [pet, sheet]);
  async function turnOn() {
    const on = await askReminders().catch(() => false);
    setNeedsOk(!on);
    if (on) setState((st) => ({ settings: { ...st.settings, vaccine: true } }));
    toast(on ? 'Хугацаа болоход утас тань сануулна.' : 'Утасны тохиргооноос мэдэгдлийг зөвшөөрнө үү.');
  }
  if (!pet) {
    return (
      <Screen tab="pets" root title="Миний амьтад">
        <Empty icon="paw-print" title="Бүртгэлтэй амьтан алга" text="Амьтнаа бүртгэвэл вакцины хугацаа нь харагдана.">
          <Button label="Амьтан бүртгэх" icon="plus" onPress={() => router.push('/pet-form')} />
        </Empty>
      </Screen>
    );
  }
  const max = Math.max(...pet.weights.map((w) => w.kg));
  const min = Math.min(...pet.weights.map((w) => w.kg));
  const base = min - Math.max((max - min) * 1.4, max * 0.05); // ялгаа нь харагдахаар суурийг дээшлүүлнэ
  const vaccines = pet.vaccines.map((v, i) => ({ ...v, i })).sort((x, y) => (x.next || '9').localeCompare(y.next || '9'));
  const removeVaccine = (i: number) => savePet({ ...pet, vaccines: pet.vaccines.filter((_, k) => k !== i) });

  return (
    <Screen tab="pets" root title="Миний амьтад" action={{ icon: 'plus', label: 'Амьтан нэмэх', onPress: () => router.push('/pet-form') }}>
      {pets.length > 1 ? <Chips options={pets.map((p) => [p.id, p.name] as const)} value={pet.id} onChange={(petId) => setState({ petId })} /> : null}
      <Row style={{ gap: 16 }}>
        <Photo src={pet.photo} style={{ width: 112, height: 112, borderRadius: 24 }} label={pet.name} />
        <View style={{ flex: 1, gap: 2 }}>
          <T v="h1">{pet.name}</T>
          <T v="small">{[pet.breed || speciesName[pet.species], pet.sex, ageOf(pet.born)].join(', ')}</T>
          <TextLink label="Засах" onPress={() => router.push(`/pet-form?id=${pet.id}`)} />
        </View>
      </Row>

      <Card title="Вакцин" right={<TextLink label="Нэмэх" onPress={() => setSheet('vaccine')} />}>
        {vaccines.map((v) => (
          <View key={v.i} style={{ gap: 10 }}>
          <ItemRow plain icon={v.kind === 'pill' ? 'pill' : 'syringe'} tone={isDue(v) ? 'orange' : 'mint'} title={v.name}
            text={v.next ? `Дараагийнх: ${formatDate(v.next)} (${daysLeft(v.next)})` : `Хийлгэсэн: ${formatDate(v.date)}`}
            right={<IconButton name="x" label={`${v.name} устгах`} onPress={() => setDrop(v.i)} />} />
            {isDue(v) ? <Button label="Хийлгэсэн гэж тэмдэглэх" icon="check" kind="soft" onPress={() => { setAgain(v.i); setSheet('vaccine'); }} /> : null}
          </View>
        ))}
        {vaccines.length ? null : <T v="small">{supported ? 'Вакцинаа нэмбэл хугацаа болоход утас тань сануулна.' : 'Вакцинаа нэмбэл хугацаа нь энд харагдана.'}</T>}
        <TextLink label="Ямар вакцин хэзээ хийлгэх вэ?" arrow onPress={() => router.push('/vaccines')} />
        {needsOk && vaccines.some((v) => v.next) ? <Button label="Утсанд сануулга авах" icon="bell" kind="soft" onPress={turnOn} /> : null}
      </Card>
      <Row style={{ alignItems: 'stretch' }}>
        <Big icon="utensils" label="Хоол" onPress={() => router.push('/food')} />
        <Big icon="heart-pulse" label="Эрүүл мэнд" onPress={() => router.push('/health')} />
      </Row>

      <Card title="Жин" right={<T v="h2">{pet.weight} кг</T>}>
        {pet.weights.length > 1 ? (
          <Row style={{ alignItems: 'flex-end', gap: 8 }}>
            {pet.weights.map((w, i) => {
              const last = i === pet.weights.length - 1;
              return (
                <View key={i} style={{ flex: 1, maxWidth: 80, gap: 6 }}>
                  <T v="captionBold" c={last ? color.accent : color.muted}>{w.kg}</T>
                  <View style={{ height: Math.max(16, ((w.kg - base) / (max - base)) * 72), borderRadius: 6, backgroundColor: last ? color.brand : color.greenSoft }} />
                  <T v="caption">{w.month}-р сар</T>
                </View>
              );
            })}
          </Row>
        ) : <T v="small">«Засах» дээр шинэ жинг нь бичвэл өөрчлөлт нь энд харагдана.</T>}
      </Card>
      {pet.allergy || pet.mark || pet.color ? (
        <Card title="Мэдээлэл">
          {[['Өнгө', pet.color], ['Онцгой шинж', pet.mark], ['Харшил', pet.allergy]].filter(([, v]) => v).map(([k, v]) => <View key={k}><T v="caption">{k}</T><T>{v}</T></View>)}
        </Card>
      ) : null}
      <Card title="Эмчид үзүүлсэн" right={<TextLink label="Нэмэх" onPress={() => setSheet('visit')} />}>
        {pet.visits.map((v, i) => <ItemRow key={i} plain icon="stethoscope" title={v.name} text={formatDate(v.date)} />)}
        {pet.visits.length ? null : <T v="small">Бүртгэл алга.</T>}
      </Card>
      <Button label="Алга болсон гэж зарлах" icon="flag" kind="soft" onPress={() => router.push(`/report?kind=lost&pet=${pet.id}`)} />
      <Button label={`${pet.name}: бүртгэл устгах`} icon="trash-2" kind="plain" onPress={() => setSheet('delete')} />
      <RecordSheet key={`${pet.id}${sheet}${again}`} open={sheet === 'vaccine' || sheet === 'visit'} visit={sheet === 'visit'} pet={pet} again={again} onClose={() => { setSheet(''); setAgain(-1); }} />
      <Sheet open={drop >= 0} onClose={() => setDrop(-1)} title="Вакциныг устгах уу?">
        <T>{pet.vaccines[drop]?.name}</T>
        <Button label="Устгах" icon="trash-2" onPress={() => { removeVaccine(drop); setDrop(-1); }} />
        <Button label="Болих" kind="plain" onPress={() => setDrop(-1)} />
      </Sheet>
      <Sheet open={sheet === 'delete'} onClose={() => setSheet('')} title={`${pet.name}: бүртгэл устгах уу?`}>
        <T v="small">Вакцин, жин, эмчилгээний түүх нь хамт устана. Буцаах боломжгүй.</T>
        <Button label="Устгах" icon="trash-2" onPress={() => { setSheet(''); setState((st) => ({ pets: st.pets.filter((p) => p.id !== pet.id), petId: '' })); toast('Бүртгэлийг устгалаа.'); }} />
        <Button label="Болих" kind="plain" onPress={() => setSheet('')} />
      </Sheet>
    </Screen>
  );
}

function Big({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.tile, pressed && { backgroundColor: color.mint }]}>
      <Icon name={icon} size={26} tint={color.accent} /><T v="bold" style={{ textAlign: 'center' }}>{label}</T>
    </Pressable>
  );
}

function RecordSheet({ open, visit, pet, again, onClose }: { open: boolean; visit: boolean; pet: Pet; again: number; onClose: () => void }) {
  const old = visit ? undefined : pet.vaccines[again];
  const weeks = ageWeeks(pet);
  const preset = PRESETS.find((p) => p.name === old?.name) ?? (old?.kind === 'pill' ? PRESETS[2]! : PRESETS[old ? 1 : 0]!);
  const [kind, setKind] = useState(old?.kind ?? preset.kind);
  const [name, setName] = useState(old?.name ?? (visit ? '' : preset.name));
  const [date, setDate] = useState(() => new Date().toISOString());
  const [next, setNext] = useState(() => daysFromNow(preset.days(weeks)));
  const after = (from: string, days: number) => new Date(new Date(from).getTime() + days * 864e5).toISOString();
  async function save() {
    const label = name.trim() || (visit ? 'Үзлэг' : kind === 'pill' ? 'Туулгалт' : 'Вакцин');
    const record = { name: label, date, next, kind };
    savePet(visit ? { ...pet, visits: [{ name: label, date }, ...pet.visits] } : { ...pet, vaccines: old ? pet.vaccines.map((v, i) => (i === again ? record : v)) : [...pet.vaccines, record] });
    onClose();
    if (visit) return toast('Хадгаллаа.');
    const on = getState().settings.vaccine && await askReminders().catch(() => false);
    toast(on ? 'Хадгаллаа. Утас тань сануулна.' : 'Хадгаллаа.');
  }
  return (
    <Sheet open={open} onClose={onClose} title={visit ? 'Эмчид үзүүлсэн' : old ? 'Хийлгэснийг тэмдэглэх' : 'Вакцин нэмэх'}>
      {visit || old ? null : <Chips options={PRESETS.map((p) => p.name)} value={name} onChange={(n) => { const p = PRESETS.find((x) => x.name === n)!; setName(n); setKind(p.kind); setNext(after(date, p.days(weeks))); }} />}
      <Field label={visit ? 'Юу хийлгэсэн бэ?' : 'Нэр'}><Input value={name} onChangeText={setName} placeholder={visit ? 'Урьдчилан сэргийлэх үзлэг' : 'Вакцины нэр'} /></Field>
      <Field label="Хийлгэсэн өдөр"><DateField title="Хийлгэсэн өдөр" value={date} onChange={(d) => { setNext(after(d, (new Date(next).getTime() - new Date(date).getTime()) / 864e5)); setDate(d); }} past /></Field>
      {visit ? null : (
        <Field label="Дараагийн өдөр" hint="Эмчийн хэлсэн өдрийг тавиарай.">
          <Chips options={NEXT} value={String(Math.round((new Date(next).getTime() - new Date(date).getTime()) / 864e5))} onChange={(d) => setNext(after(date, Number(d)))} />
          <DateField title="Дараагийн өдөр" value={next} onChange={setNext} />
        </Field>
      )}
      <Button label="Хадгалах" icon="check" onPress={save} />
    </Sheet>
  );
}

const s = themed(() => ({
  tile: { flex: 1, minHeight: 92, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
}));
