import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, View } from 'react-native';
import { DateField, PhotoField } from '../components/pieces';
import { Screen, useBack } from '../components/Screen';
import { Button, Card, Chips, Field, Input, Note, Row, Select, T, toast } from '../components/ui';
import { daysFromNow } from '../lib/format';
import { addSamplePets, setState, useStore } from '../lib/store';
import type { Pet, Species } from '../lib/types';
import { color } from '../theme';

const ALLERGIES = ['Байхгүй', 'Тахиа', 'Сүү', 'Улаан буудай'];

export default function PetForm() {
  const { id, first } = useLocalSearchParams<{ id?: string; first?: string }>();
  const router = useRouter();
  const goBack = useBack();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const old = useStore().pets.find((p) => p.id === id);
  const [photo, setPhoto] = useState(old?.photo ?? '');
  const [name, setName] = useState(old?.name ?? '');
  const [species, setSpecies] = useState<Species>(old?.species ?? 'dog');
  const [breed, setBreed] = useState(old?.breed ?? '');
  const [born, setBorn] = useState(old?.born ?? daysFromNow(-365));
  const [weight, setWeight] = useState(old ? String(old.weight) : '');
  const [tint, setTint] = useState(old?.color ?? '');
  const [sex, setSex] = useState<'Эр' | 'Эм'>(old?.sex ?? 'Эр');
  const [allergy, setAllergy] = useState(old?.allergy || 'Байхгүй');
  const [mark, setMark] = useState(old?.mark ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const clear = (key: string) => setErrors((e) => ({ ...e, [key]: '' }));

  function submit() {
    const kg = Math.round(Number(weight.replace(',', '.').replace(/[^\d.]/g, '')) * 10) / 10;
    const bad: Record<string, string> = {};
    if (!photo) bad.photo = 'Амьтныхаа зургийг оруулна уу.';
    if (!name.trim()) bad.name = 'Нэрийг бичнэ үү.';
    if (!(kg > 0 && kg < 150)) bad.weight = 'Жинг кг-аар бичнэ үү.';
    setErrors(bad);
    if (Object.keys(bad).length) {
      scroll.current?.scrollTo({ y: bad.photo ? 0 : 200, animated: true });
      return toast(Object.values(bad)[0]!);
    }
    const month = new Date().getMonth() + 1;
    const weights = [...(old?.weights ?? [])];
    if (weights.at(-1)?.month === month) weights.pop();
    const pet: Pet = {
      vaccines: [], visits: [], history: '', ...old, id: old?.id ?? `p${Date.now()}`, photo, name: name.trim(), species, breed: breed.trim(), born, weight: kg,
      weights: [...weights, { month, kg }].slice(-5), color: tint.trim(), sex, allergy: allergy === 'Байхгүй' ? '' : allergy, mark: mark.trim(),
    };
    setState((s) => ({ pets: old ? s.pets.map((p) => (p.id === pet.id ? pet : p)) : [...s.pets, pet], petId: pet.id }));
    toast(old ? 'Бүртгэлийг шинэчиллээ.' : `${pet.name} бүртгэгдлээ.`);
    if (old) goBack();
    else router.dismissTo('/pets');
  }

  return (
    <Screen tab="pets" scrollRef={scroll} title={old ? 'Бүртгэл засах' : 'Амьтан бүртгэх'} sub={old ? old.name : first ? '2-р алхам, нийт 3' : 'Шинэ амьтан нэмэх'}>
      {first ? (
        <Row style={{ gap: 8 }}>{[1, 1, 0].map((on, i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: on ? color.brand : color.line }} />)}</Row>
      ) : null}
      <PhotoField height={200} photo={photo} error={errors.photo} onChange={(p) => { setPhoto(p); clear('photo'); }} title="Амьтныхаа зургийг оруулах" text="Урдаас нь, гэрэлтэй газар авна уу" />
      <Note icon="sparkles">Зургаас үүлдэр таних AI хараахан холбогдоогүй. Мэдээллээ өөрөө бөглөнө үү.</Note>
      <Card title="Үндсэн мэдээлэл">
        <Field label="Нэр" error={errors.name}><Input icon="paw-print" bad={!!errors.name} value={name} onChangeText={(t) => { setName(t); clear('name'); }} placeholder="Хасар" /></Field>
        <Field label="Төрөл"><Select title="Төрөл" options={[['dog', 'Нохой'], ['cat', 'Муур']] as const} value={species} onChange={setSpecies} /></Field>
        <Field label="Үүлдэр"><Input icon={species} value={breed} onChangeText={setBreed} placeholder="Леонбергер" /></Field>
        <Field label="Төрсөн огноо"><DateField title="Төрсөн огноо" value={born} onChange={setBorn} past /></Field>
        <Field label="Жин, кг" error={errors.weight}><Input icon="weight" bad={!!errors.weight} keyboardType="decimal-pad" value={weight} onChangeText={(t) => { setWeight(t); clear('weight'); }} placeholder="32" /></Field>
        <Field label="Өнгө"><Input icon="eye" value={tint} onChangeText={setTint} placeholder="Хар, хүрэн" /></Field>
      </Card>
      <Card>
        <Field label="Хүйс"><Chips options={['Эр', 'Эм'] as const} value={sex} onChange={setSex} /></Field>
        <Field label="Харшил"><Chips options={ALLERGIES} value={allergy} onChange={setAllergy} /></Field>
        <Field label="Онцгой шинж тэмдэг"><Input icon="flag" value={mark} onChangeText={setMark} placeholder="Цээжиндээ цайвар толботой" /></Field>
      </Card>
      <Button label="Хадгалах" icon="check" onPress={submit} />
      {first ? (
        <View style={{ gap: 4 }}>
          <Button label="Жишээ амьтадтай үзэх" icon="paw-print" kind="soft" onPress={() => { addSamplePets(); router.dismissTo('/'); }} />
          <T v="caption" style={{ textAlign: 'center' }}>Хасар, Мишээл хоёрыг дараа нь устгаж болно.</T>
        </View>
      ) : null}
    </Screen>
  );
}
