import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { View, type ScrollView } from 'react-native';
import { PetMap } from '../components/PetMap';
import { DateField, PhotoField } from '../components/pieces';
import { PlacePicker } from '../components/PlacePicker';
import { Screen } from '../components/Screen';
import { Button, Card, Chips, Field, Input, Note, Row, Segments, Select, T, TextLink, Toggle, toast } from '../components/ui';
import { speciesName } from '../lib/format';
import { DISTRICTS, getMyCoords, UB_CENTER } from '../lib/geo';
import { useGate } from '../lib/guest';
import { createReport } from '../lib/reports';
import { addEvent, useStore } from '../lib/store';
import type { Coords, Pet, Species } from '../lib/types';
import { useTheme } from '../theme';

const SPECIES = [['dog', 'Нохой'], ['cat', 'Муур']] as const;

const sizeOf = (pet?: Pet) => (!pet ? '' : pet.weight >= 25 ? 'Том' : pet.weight >= 10 ? 'Дунд' : 'Жижиг');

/** Алга болсон (26) болон олдсон (09) амьтан мэдээлэх маягт. */
export default function ReportForm() {
  useTheme();
  const params = useLocalSearchParams<{ kind?: string; pet?: string }>();
  const lost = params.kind !== 'found';
  const router = useRouter();
  const { user, pets } = useStore();
  const pet = lost ? pets.find((p) => p.id === params.pet) : undefined;
  const [petId, setPetId] = useState('');
  const [more, setMore] = useState(!!pet);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const [photo, setPhoto] = useState(pet?.photo ?? '');
  const [name, setName] = useState(pet?.name ?? '');
  const [species, setSpecies] = useState<Species>(pet?.species ?? 'dog');
  const [breed, setBreed] = useState(pet?.breed ?? '');
  const [tint, setTint] = useState(pet?.color ?? '');
  const [size, setSize] = useState(sizeOf(pet));
  const [mark, setMark] = useState(pet?.mark ?? '');
  const [condition, setCondition] = useState('');
  const [place, setPlace] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString());
  const [gps, setGps] = useState(false);
  const [spot, setSpot] = useState<Coords | null>(null);
  const [picking, setPicking] = useState(false);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [district, setDistrict] = useState(DISTRICTS.find((d) => d.name === user?.district)?.name ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const waiting = useRef(false);
  const { ask } = useGate();

  useEffect(() => {
    if (!gps) return;
    let live = true;
    getMyCoords().then((c) => {
      if (!live) return;
      setCoords(c);
      if (!c) { setGps(false); toast('Байршил олдсонгүй. Дүүргээ сонгоно уу.', true); }
    });
    return () => { live = false; };
  }, [gps]);

  // Бүртгэлгүй хүн эхлээд бөглөөд, бүртгүүлмэгц нь шууд нийтэлнэ.
  useEffect(() => { if (user && waiting.current) { waiting.current = false; submit(); } }, [user]);

  const at = gps ? coords : spot ?? DISTRICTS.find((d) => d.name === district)?.coords;
  const clear = (key: string) => setErrors((e) => ({ ...e, [key]: '' }));

  /** Бүртгэлтэй амьтны мэдээллийг маягтад бөглөнө. */
  function fill(next: string) {
    const p = pets.find((x) => x.id === next);
    setPetId(next);
    setPhoto(p?.photo ?? '');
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
    if (!photo.startsWith('data:')) bad.photo = 'Зураг оруулна уу.';
    if (!place.trim()) bad.place = 'Газрыг бичнэ үү.';
    if (!gps && !spot && !district) bad.at = 'Аль хавьд болохыг заана уу.';
    setErrors(bad);
    if (Object.keys(bad).length) {
      if (bad.photo) scroll.current?.scrollTo({ y: 0, animated: true });
      return toast(Object.values(bad)[0]!, true);
    }
    if (!at) return toast('Байршлыг тань тогтоож байна. Түр хүлээнэ үү.');
    if (!user) { waiting.current = true; return void ask('post'); }
    setBusy(true);
    try {
      const report = await createReport({
        kind: lost ? 'lost' : 'found', species, name: lost ? name.trim() : '', breed: breed.trim(), color: tint.trim(), size: lost ? size : '',
        condition: lost ? '' : condition, description: mark.trim(), place: place.trim(), lastSeenAt: date, approx: !gps && !spot, ...at,
      }, photo);
      addEvent({ icon: 'flag', title: lost ? `${name.trim() || speciesName[species]}: зар оруулсан` : 'Олдсон амьтны зар оруулсан', text: place.trim(), to: `/pet/${report.id}` });
      router.replace(`/poster/${report.id}?fresh=1`);
    } catch (e) {
      toast((e as Error).message, true);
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
      <PhotoField photo={photo} error={errors.photo} onChange={(p) => { setPhoto(p); clear('photo'); }} title="Зураг оруулах" text="Нүүр нь тод харагдсан зураг" />
      <Field label="Төрөл"><Segments options={SPECIES} value={species} onChange={setSpecies} /></Field>
      {lost ? <Field label="Нэр" optional><Input value={name} onChangeText={setName} placeholder="Хасар" maxLength={40} /></Field> : null}
      <Field label={lost ? 'Сүүлд хаана харагдсан бэ?' : 'Хаанаас олсон бэ?'} error={errors.place}>
        <Input icon="map-pin" bad={!!errors.place} value={place} onChangeText={(t) => { setPlace(t); clear('place'); }} placeholder="Зайсан, 11-р хороо" maxLength={120} />
      </Field>
      <Row><T style={{ flex: 1 }}>Би яг одоо тэнд байна</T><Toggle label="GPS байршил" on={gps} onChange={(on) => { setGps(on); clear('at'); }} /></Row>
      {gps ? (coords ? <T v="caption">Байршлыг орууллаа. Зар дээр 100 м орчим зөрүүтэй харагдана.</T> : <T v="caption">Байршлыг тогтоож байна…</T>)
        : spot ? (
          <View style={{ gap: 8 }}>
            <PetMap key={`${spot.latitude},${spot.longitude}`} still center={spot} spanKm={1.6} circleKm={0.15} style={{ height: 150, borderRadius: 12 }} />
            <Row><T v="caption" style={{ flex: 1 }}>Зар дээр 100 м орчим зөрүүтэй харагдана.</T><TextLink label="Солих" onPress={() => setPicking(true)} /><TextLink label="Хасах" onPress={() => setSpot(null)} /></Row>
          </View>
        ) : (
          <>
            <Button label="Газрын зураг дээр заах" icon="map" kind="soft" onPress={() => setPicking(true)} />
            <Field label="Эсвэл дүүрэг сонгоно" error={errors.at}><Select title="Дүүрэг" options={DISTRICTS.map((d) => [d.name, d.name] as const)} value={district} onChange={(d) => { setDistrict(d); clear('at'); }} /></Field>
          </>
        )}
      {picking ? <PlacePicker open near={!!spot} start={spot ?? DISTRICTS.find((d) => d.name === district)?.coords ?? UB_CENTER} onPick={(c) => { setSpot(c); clear('at'); }} onClose={() => setPicking(false)} /> : null}
      <Field label="Хэзээ?"><DateField title="Хэзээ?" value={date} onChange={setDate} time past /></Field>

      <Button label={more ? 'Нэмэлт мэдээллийг хураах' : 'Нэмэлт мэдээлэл бичих'} icon={more ? 'minus' : 'plus'} kind="soft" onPress={() => setMore(!more)} />
      {more ? (
        <Card>
          {lost ? (
            <>
              <Field label="Үүлдэр"><Input value={breed} onChangeText={setBreed} placeholder="Леонбергер" maxLength={80} /></Field>
              <Field label="Өнгө"><Input value={tint} onChangeText={setTint} placeholder="Хар, хүрэн" maxLength={80} /></Field>
              <Field label="Хэмжээ"><Chips options={['Жижиг', 'Дунд', 'Том']} value={size} onChange={setSize} /></Field>
            </>
          ) : <><Field label="Ямар харагдаж байна?"><Input value={breed} onChangeText={setBreed} placeholder="Саарал, богино үстэй" maxLength={80} /></Field><Field label="Байдал"><Chips options={['Эрүүл', 'Бэртсэн', 'Айсан', 'Өлссөн']} value={condition} onChange={setCondition} /></Field></>}
          <Field label="Онцгой шинж"><Input value={mark} onChangeText={setMark} placeholder="Ногоон хүзүүвчтэй" maxLength={500} /></Field>
        </Card>
      ) : null}
      {lost ? null : <Note icon="triangle-alert" tone="orange">Бэртсэн бол болгоомжтой барьж, эмнэлэгт хүргээрэй.</Note>}
      <T v="caption">Зар бүртгэлгүй хүмүүст ч харагдана. Утас, хаягаа тайлбарт бүү бичээрэй, хүмүүс чат руу чинь бичнэ.</T>
      <Button label="Зар нийтлэх" icon="check" busy={busy} onPress={submit} />
    </Screen>
  );
}
