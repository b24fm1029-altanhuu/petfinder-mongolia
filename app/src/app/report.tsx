import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import type { ScrollView } from 'react-native';
import { DateField, PhotoField } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Button, Card, Chips, Field, Input, Note, Row, Segments, Select, T, Toggle, toast } from '../components/ui';
import { DISTRICTS, getMyCoords } from '../lib/geo';
import { createReport, usesApi } from '../lib/reports';
import { addEvent, useStore } from '../lib/store';
import type { Coords, Pet, Species } from '../lib/types';

const SPECIES = [['dog', 'Нохой'], ['cat', 'Муур']] as const;

const sizeOf = (pet?: Pet) => (!pet ? '' : pet.weight >= 25 ? 'Том' : pet.weight >= 10 ? 'Дунд' : 'Жижиг');

/** Алга болсон (26) болон олдсон (09) амьтан мэдээлэх маягт. */
export default function ReportForm() {
  const params = useLocalSearchParams<{ kind?: string; pet?: string }>();
  const lost = params.kind !== 'found';
  const router = useRouter();
  const { user, pets } = useStore();
  const pet = lost ? pets.find((p) => p.id === params.pet) : undefined;
  const [petId, setPetId] = useState('');
  const [more, setMore] = useState(!!pet);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const [photo, setPhoto] = useState(usesApi ? '' : pet?.photo ?? '');
  const [name, setName] = useState(pet?.name ?? '');
  const [species, setSpecies] = useState<Species>(pet?.species ?? 'dog');
  const [breed, setBreed] = useState(pet?.breed ?? '');
  const [tint, setTint] = useState(pet?.color ?? '');
  const [size, setSize] = useState(sizeOf(pet));
  const [mark, setMark] = useState(pet?.mark ?? '');
  const [condition, setCondition] = useState('');
  const [place, setPlace] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString());
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [gps, setGps] = useState(false);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [district, setDistrict] = useState(DISTRICTS.find((d) => d.name === user?.district)?.name ?? DISTRICTS[0]!.name);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!gps) return;
    let live = true;
    getMyCoords().then((c) => {
      if (!live) return;
      setCoords(c);
      if (!c) { setGps(false); toast('Байршил олдсонгүй. Дүүргээ сонгоно уу.'); }
    });
    return () => { live = false; };
  }, [gps]);

  const at = gps ? coords : DISTRICTS.find((d) => d.name === district)!.coords;
  const clear = (key: string) => setErrors((e) => ({ ...e, [key]: '' }));

  /** Бүртгэлтэй амьтны мэдээллийг маягтад бөглөнө. */
  function fill(next: string) {
    const p = pets.find((x) => x.id === next);
    setPetId(next);
    if (!usesApi) setPhoto(p?.photo ?? '');
    setName(p?.name ?? '');
    setSpecies(p?.species ?? 'dog');
    setBreed(p?.breed ?? '');
    setTint(p?.color ?? '');
    setSize(sizeOf(p));
    setMark(p?.mark ?? '');
    setErrors({});
  }

  async function submit() {
    const bad: Record<string, string> = {};
    if (usesApi ? !/^https?:\/\/\S+$/.test(photo) : !photo) bad.photo = usesApi ? 'https:// гэж эхэлсэн холбоос бичнэ үү.' : 'Зураг оруулна уу.';
    if (lost && !name.trim()) bad.name = 'Нэрийг нь бичнэ үү.';
    if (!lost && !breed.trim()) bad.breed = 'Ямар харагдаж байгааг бичнэ үү.';
    if (!place.trim()) bad.place = 'Газрыг бичнэ үү.';
    setErrors(bad);
    if (Object.keys(bad).length) {
      if (bad.photo || bad.name || bad.breed) scroll.current?.scrollTo({ y: 0, animated: true });
      return toast(Object.values(bad)[0]!);
    }
    if (!at) return toast('Байршлыг тань тогтоож байна. Түр хүлээнэ үү.');
    setBusy(true);
    try {
      const report = await createReport({
        kind: lost ? 'lost' : 'found', species, name: lost ? name.trim() : '', breed: breed.trim(), color: tint.trim(), size: lost ? size : '',
        condition: lost ? '' : condition, description: mark.trim(), place: place.trim(), phone: phone.trim(), photo, lastSeenAt: date, approx: !gps, ...at,
      });
      addEvent({ icon: 'flag', title: lost ? `${name.trim()}: зар оруулсан` : 'Олдсон амьтны зар оруулсан', text: place.trim(), to: `/pet/${report.id}` });
      router.replace(`/poster/${report.id}?fresh=1`);
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Screen scrollRef={scroll} title={lost ? 'Алга болсон амьтан' : 'Олдсон амьтан'}>
      {lost && pets.length && !params.pet ? (
        <Field label="Аль амьтан бэ?">
          <Chips options={[...pets.map((p) => [p.id, p.name] as const), ['', 'Өөр амьтан'] as const]} value={petId} onChange={fill} />
        </Field>
      ) : null}
      {usesApi ? (
        // petfinder-api зураг хүлээн авдаггүй, зөвхөн холбоос авдаг.
        <Field label="Зургийн холбоос" error={errors.photo} hint="Сервер зургийн файл хараахан авдаггүй.">
          <Input icon="image" bad={!!errors.photo} autoCapitalize="none" keyboardType="url" value={photo} onChangeText={(p) => { setPhoto(p.trim()); clear('photo'); }} placeholder="https://" />
        </Field>
      ) : (
        <PhotoField photo={photo} error={errors.photo} onChange={(p) => { setPhoto(p); clear('photo'); }} title="Зураг оруулах" text="Нүүр нь тод харагдсан зураг" />
      )}
      <Field label="Төрөл"><Segments options={SPECIES} value={species} onChange={setSpecies} /></Field>
      {lost ? <Field label="Нэр" error={errors.name}><Input bad={!!errors.name} value={name} onChangeText={(t) => { setName(t); clear('name'); }} placeholder="Хасар" /></Field> : (
        <Field label="Ямар харагдаж байна?" error={errors.breed}><Input bad={!!errors.breed} value={breed} onChangeText={(t) => { setBreed(t); clear('breed'); }} placeholder="Саарал, богино үстэй" /></Field>
      )}
      <Field label={lost ? 'Сүүлд хаана харагдсан бэ?' : 'Хаанаас олсон бэ?'} error={errors.place}>
        <Input icon="map-pin" bad={!!errors.place} value={place} onChangeText={(t) => { setPlace(t); clear('place'); }} placeholder="Зайсан, 11-р хороо" />
      </Field>
      <Row><T style={{ flex: 1 }}>Би яг одоо тэнд байна</T><Toggle label="GPS байршил" on={gps} onChange={setGps} /></Row>
      {gps ? (coords ? <T v="caption">Утасны байршлыг зарт орууллаа.</T> : <T v="caption">Байршлыг тогтоож байна…</T>)
        : <Field label="Дүүрэг"><Select title="Дүүрэг" options={DISTRICTS.map((d) => [d.name, d.name] as const)} value={district} onChange={setDistrict} /></Field>}
      <Field label="Хэзээ?"><DateField title="Хэзээ?" value={date} onChange={setDate} time past /></Field>
      <Field label="Холбоо барих утас" hint="Түгээх зурган дээр гарна. Тэнд нь нууж болно."><Input icon="phone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} placeholder="9900 0000" /></Field>

      <Button label={more ? 'Нэмэлт мэдээллийг хураах' : 'Нэмэлт мэдээлэл бичих'} icon={more ? 'minus' : 'plus'} kind="soft" onPress={() => setMore(!more)} />
      {more ? (
        <Card>
          {lost ? (
            <>
              <Field label="Үүлдэр"><Input value={breed} onChangeText={setBreed} placeholder="Леонбергер" /></Field>
              <Field label="Өнгө"><Input value={tint} onChangeText={setTint} placeholder="Хар, хүрэн" /></Field>
              <Field label="Хэмжээ"><Chips options={['Жижиг', 'Дунд', 'Том']} value={size} onChange={setSize} /></Field>
            </>
          ) : <Field label="Байдал"><Chips options={['Эрүүл', 'Бэртсэн', 'Айсан', 'Өлссөн']} value={condition} onChange={setCondition} /></Field>}
          <Field label="Онцгой шинж"><Input value={mark} onChangeText={setMark} placeholder="Ногоон хүзүүвчтэй" /></Field>
        </Card>
      ) : null}
      {lost ? null : <Note icon="triangle-alert" tone="orange">Бэртсэн бол болгоомжтой барьж, эмнэлэгт хүргээрэй.</Note>}
      <Button label="Зар бэлдэх" icon="check" busy={busy} onPress={submit} />
    </Screen>
  );
}
