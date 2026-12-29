import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import type { ScrollView } from 'react-native';
import { MiniMap } from '../components/Map';
import { DateField, PhotoField } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Button, Card, Chips, Field, Icon, Input, Loading, Note, Row, Select, T, Toggle, toast } from '../components/ui';
import { DISTRICTS, getMyCoords } from '../lib/geo';
import { createReport, usesApi } from '../lib/reports';
import { addEvent, useStore } from '../lib/store';
import type { Coords, Species } from '../lib/types';

const SPECIES = [['dog', 'Нохой'], ['cat', 'Муур']] as const;

/** Төөрсөн (26) болон олдсон (09) амьтан мэдээлэх маягт. */
export default function ReportForm() {
  const params = useLocalSearchParams<{ kind?: string; pet?: string }>();
  const lost = params.kind !== 'found';
  const router = useRouter();
  const { user, pets, settings } = useStore();
  const pet = lost ? pets.find((p) => p.id === params.pet) : undefined;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const [photo, setPhoto] = useState(usesApi ? '' : pet?.photo ?? '');
  const [name, setName] = useState(pet?.name ?? '');
  const [species, setSpecies] = useState<Species>(pet?.species ?? 'dog');
  const [breed, setBreed] = useState(pet?.breed ?? '');
  const [tint, setTint] = useState(pet?.color ?? '');
  const [size, setSize] = useState(!pet ? 'Дунд' : pet.weight >= 25 ? 'Том' : pet.weight >= 10 ? 'Дунд' : 'Жижиг');
  const [mark, setMark] = useState(pet?.mark ?? '');
  const [condition, setCondition] = useState('Эрүүл');
  const [place, setPlace] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString());
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [gps, setGps] = useState(settings.location);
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

  async function submit() {
    const bad: Record<string, string> = {};
    if (usesApi ? !/^https?:\/\/\S+$/.test(photo) : !photo) bad.photo = usesApi ? 'https:// гэж эхэлсэн холбоос бичнэ үү.' : 'Амьтны зургийг оруулна уу.';
    if (lost && !name.trim()) bad.name = 'Амьтныхаа нэрийг бичнэ үү.';
    if (!lost && !breed.trim()) bad.breed = 'Өнгө эсвэл үүлдрийг бичнэ үү.';
    if (!place.trim()) bad.place = 'Хаана харагдсаныг бичнэ үү.';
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
        condition: lost ? '' : condition, description: mark.trim(), place: place.trim(), phone: phone.trim(), photo, lastSeenAt: date, ...at,
      });
      addEvent({ icon: 'flag', title: lost ? `${name.trim()} төөрсөн гэж мэдээллээ` : 'Олдсон амьтан мэдээллээ', text: place.trim(), to: `/pet/${report.id}` });
      toast(usesApi ? 'Зар нийтлэгдлээ.' : 'Зар энэ утсанд хадгалагдлаа.');
      router.replace(`/match/${report.id}`);
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Screen tab="find" scrollRef={scroll} title={lost ? 'Төөрсөн амьтан' : 'Олдсон амьтан'} sub={lost ? 'Мэдээлэл тодорхой байх тусам хурдан олдоно' : 'Эзнийг нь хамтдаа олъё'}>
      {usesApi ? (
        // petfinder-api зураг хүлээн авдаггүй, зөвхөн холбоос авдаг.
        <Field label="Зургийн холбоос" error={errors.photo} hint="Сервер одоогоор зургийн файл авдаггүй тул https:// холбоос бичнэ.">
          <Input icon="image" bad={!!errors.photo} autoCapitalize="none" keyboardType="url" value={photo} onChangeText={(p) => { setPhoto(p.trim()); clear('photo'); }} placeholder="https://" />
        </Field>
      ) : (
        <PhotoField photo={photo} error={errors.photo} onChange={(p) => { setPhoto(p); clear('photo'); }}
          title={lost ? 'Тод зураг оруулах' : 'Олсон амьтныхаа зургийг авах'} text={lost ? 'Нүүр, бүтэн бие, онцгой тэмдэг' : 'Төөрсөн амьтдын зартай харьцуулна'} />
      )}
      <Card title="Амьтны мэдээлэл">
        {lost ? <Field label="Нэр" error={errors.name}><Input icon="paw-print" bad={!!errors.name} value={name} onChangeText={(t) => { setName(t); clear('name'); }} placeholder="Хасар" /></Field> : null}
        <Field label="Төрөл"><Select title="Төрөл" options={SPECIES} value={species} onChange={setSpecies} /></Field>
        {lost ? (
          <>
            <Field label="Үүлдэр"><Input icon={species} value={breed} onChangeText={setBreed} placeholder="Леонбергер" /></Field>
            <Field label="Өнгө"><Input icon="eye" value={tint} onChangeText={setTint} placeholder="Хар, хүрэн" /></Field>
            <Field label="Хэмжээ"><Chips options={['Жижиг', 'Дунд', 'Том']} value={size} onChange={setSize} /></Field>
            <Field label="Онцгой шинж тэмдэг"><Input icon="flag" value={mark} onChangeText={setMark} placeholder="Ногоон хүзүүвчтэй" /></Field>
          </>
        ) : (
          <>
            <Field label="Өнгө, үүлдэр" error={errors.breed}><Input icon={species} bad={!!errors.breed} value={breed} onChangeText={(t) => { setBreed(t); clear('breed'); }} placeholder="Саарал, богино үстэй" /></Field>
            <Field label="Одоогийн байдал"><Chips options={['Эрүүл', 'Бэртсэн', 'Айсан', 'Өлссөн']} value={condition} onChange={setCondition} /></Field>
          </>
        )}
      </Card>
      <Card title="Сүүлд харагдсан газар">
        {at ? <MiniMap coords={at} kind="lost" height={170} /> : <Loading />}
        <Field label="Байршил" error={errors.place}><Input icon="map-pin" bad={!!errors.place} value={place} onChangeText={(t) => { setPlace(t); clear('place'); }} placeholder="Зайсан, Хан-Уул дүүрэг" /></Field>
        <Row><T v="smallBold" style={{ flex: 1 }}>Одоогийн GPS байршлыг ашиглах</T><Toggle label="GPS байршил" on={gps} onChange={setGps} /></Row>
        {gps ? null : <Field label="Дүүрэг"><Select title="Дүүрэг" options={DISTRICTS.map((d) => [d.name, d.name] as const)} value={district} onChange={setDistrict} /></Field>}
      </Card>
      <Card>
        <Field label={lost ? 'Төөрсөн огноо' : 'Олсон огноо'}><DateField title={lost ? 'Төөрсөн огноо' : 'Олсон огноо'} value={date} onChange={setDate} time past /></Field>
        <Field label={lost ? 'Холбоо барих утас' : 'Холбоо барих'}><Input icon="phone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} placeholder="9900 0000" /></Field>
        <Row style={{ gap: 8 }}><Icon name="shield-check" size={18} /><T v="caption" style={{ flex: 1 }}>Утасны дугаар зөвхөн энэ утсанд хадгалагдана, хэнд ч харагдахгүй.</T></Row>
      </Card>
      {lost ? null : <Note icon="triangle-alert" tone="orange">Бэртсэн амьтныг болгоомжтой барьж, ойрын эмнэлэгт хүргээрэй.</Note>}
      <Button label={lost ? 'Зар нийтлэх' : 'Мэдээлэл илгээх'} icon="send" busy={busy} onPress={submit} />
      {lost ? null : <Button label="Ойрын эмнэлэг харах" icon="stethoscope" kind="plain" onPress={() => router.push('/vets')} />}
    </Screen>
  );
}
