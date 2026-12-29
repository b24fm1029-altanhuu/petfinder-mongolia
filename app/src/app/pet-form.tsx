import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, View } from 'react-native';
import { DateField, PhotoField } from '../components/pieces';
import { Screen, useBack } from '../components/Screen';
import { Button, Card, Chips, Field, Input, Segments, toast } from '../components/ui';
import { daysFromNow } from '../lib/format';
import { addSamplePets, setState, useStore } from '../lib/store';
import type { Pet, Species } from '../lib/types';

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
  const [more, setMore] = useState(!!old);
  const clear = (key: string) => setErrors((e) => ({ ...e, [key]: '' }));

  function submit() {
    const kg = Math.round(Number(weight.replace(',', '.').replace(/[^\d.]/g, '')) * 10) / 10;
    const bad: Record<string, string> = {};
    if (!name.trim()) bad.name = 'Нэрийг бичнэ үү.';
    if (!(kg > 0 && kg < 150)) bad.weight = 'Жинг кг-аар бичнэ үү.';
    setErrors(bad);
    if (Object.keys(bad).length) {
      scroll.current?.scrollTo({ y: 160, animated: true });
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
    toast(old ? 'Хадгаллаа.' : `${pet.name} бүртгэгдлээ.`);
    if (old) goBack();
    else router.dismissTo('/pets');
  }

  return (
    <Screen scrollRef={scroll} title={old ? 'Мэдээлэл засах' : 'Амьтнаа бүртгэх'} sub={old?.name}>
      <PhotoField height={180} photo={photo} onChange={setPhoto} title="Зураг нэмэх" text="Дараа нэмж болно" />
      <Field label="Нэр" error={errors.name}><Input bad={!!errors.name} value={name} onChangeText={(t) => { setName(t); clear('name'); }} placeholder="Хасар" /></Field>
      <Field label="Төрөл"><Segments options={[['dog', 'Нохой'], ['cat', 'Муур']] as const} value={species} onChange={setSpecies} /></Field>
      <Field label="Хүйс"><Segments options={[['Эр', 'Эр'], ['Эм', 'Эм']] as const} value={sex} onChange={setSex} /></Field>
      <Field label="Төрсөн өдөр" hint="Яг мэдэхгүй бол ойролцоогоор."><DateField title="Төрсөн өдөр" value={born} onChange={setBorn} past /></Field>
      <Field label="Жин (кг)" error={errors.weight}><Input bad={!!errors.weight} keyboardType="decimal-pad" value={weight} onChangeText={(t) => { setWeight(t); clear('weight'); }} placeholder="32" /></Field>
      <Button label={more ? 'Нэмэлт мэдээллийг хураах' : 'Нэмэлт мэдээлэл бичих'} icon={more ? 'minus' : 'plus'} kind="soft" onPress={() => setMore(!more)} />
      {more ? (
        <Card>
          <Field label="Үүлдэр"><Input value={breed} onChangeText={setBreed} placeholder="Леонбергер" /></Field>
          <Field label="Өнгө"><Input value={tint} onChangeText={setTint} placeholder="Хар, хүрэн" /></Field>
          <Field label="Онцгой шинж"><Input value={mark} onChangeText={setMark} placeholder="Цээжиндээ цагаан толботой" /></Field>
          <Field label="Харшил"><Chips options={ALLERGIES} value={allergy} onChange={setAllergy} /></Field>
        </Card>
      ) : null}
      <Button label="Хадгалах" icon="check" onPress={submit} />
      {first ? (
        <View style={{ gap: 4 }}>
          <Button label="Дараа бүртгэх" kind="plain" onPress={() => router.dismissTo('/')} />
          <Button label="Жишээ амьтадтай үзэх" kind="plain" onPress={() => { addSamplePets(); router.dismissTo('/'); }} />
        </View>
      ) : null}
    </Screen>
  );
}
