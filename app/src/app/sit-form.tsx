import { useRouter } from 'expo-router';
import { useState } from 'react';
import { DateField, PhotoField } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Button, Chips, Field, Input, Note, Segments, Select, T, toast } from '../components/ui';
import { DISTRICTS } from '../lib/geo';
import { createSit, hasPhone, MODES, type SitMode } from '../lib/sits';
import { useStore } from '../lib/store';
import type { Species } from '../lib/types';
import { useTheme } from '../theme';

/** Маргаашийн (эсвэл хэдэн хоногийн дараах) бүхэл цаг. */
const at = (days: number, hour: number) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d.toISOString(); };

export default function SitForm() {
  useTheme();
  const router = useRouter();
  const { user, pets } = useStore();
  const [petId, setPetId] = useState(pets[0]?.id ?? '');
  const [name, setName] = useState(pets[0]?.name ?? '');
  const [species, setSpecies] = useState<Species>(pets[0]?.species ?? 'dog');
  const [photo, setPhoto] = useState(pets[0]?.photo ?? '');
  const [start, setStart] = useState(() => at(1, 9));
  const [end, setEnd] = useState(() => at(2, 18));
  const [mode, setMode] = useState<SitMode>('home');
  const [district, setDistrict] = useState(DISTRICTS.find((d) => d.name === user?.district)?.name ?? '');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  function fill(id: string) {
    const p = pets.find((x) => x.id === id);
    setPetId(id);
    setName(p?.name ?? '');
    setSpecies(p?.species ?? 'dog');
    setPhoto(p?.photo ?? '');
  }
  /** Эхлэх цагийг хойшлуулахад үргэлжлэх хугацаа нь хэвээр үлдэнэ. */
  function moveStart(next: string) {
    const length = new Date(end).getTime() - new Date(start).getTime();
    setStart(next);
    if (new Date(end) <= new Date(next)) setEnd(new Date(new Date(next).getTime() + Math.max(length, 3 * 3600_000)).toISOString());
    setErrors({});
  }
  async function submit() {
    const [from, to] = [new Date(start).getTime(), new Date(end).getTime()];
    const bad: Record<string, string> = {};
    if (to <= from) bad.end = 'Дуусах цаг эхлэхээс хойш байна.';
    else if (to <= Date.now()) bad.end = 'Өнгөрсөн хугацаа байна.';
    else if (to - from > 60 * 864e5) bad.end = '60 хоногоос урт байж болохгүй.';
    if (!district) bad.district = 'Дүүргээ сонгоно уу.';
    if (hasPhone(`${name} ${note}`)) bad.note = 'Утасны дугаараа бүү бичээрэй. Чатаар солилцоно.';
    setErrors(bad);
    if (Object.keys(bad).length) return toast(Object.values(bad)[0]!, true);
    setBusy(true);
    try {
      const id = await createSit({ species, name: name.trim(), mode, district, startAt: start, endAt: end, note: note.trim() }, photo);
      toast('Зар нийтлэгдлээ.');
      router.replace(`/sit/${id}`);
    } catch (e) {
      toast((e as Error).message, true);
      setBusy(false);
    }
  }
  return (
    <Screen title="Харуулах хүн хайх">
      {pets.length ? <Field label="Аль амьтан бэ?"><Chips options={[...pets.map((p) => [p.id, p.name] as const), ['', 'Өөр амьтан'] as const]} value={petId} onChange={fill} /></Field> : null}
      {petId ? null : (
        <>
          <Field label="Төрөл"><Segments options={[['dog', 'Нохой'], ['cat', 'Муур']] as const} value={species} onChange={setSpecies} /></Field>
          <Field label="Нэр" optional><Input value={name} onChangeText={setName} placeholder="Хасар" maxLength={40} /></Field>
          <PhotoField height={130} photo={photo} onChange={setPhoto} title="Зураг нэмэх" text="Заавал биш" />
        </>
      )}
      <Field label="Хэзээнээс?"><DateField title="Хэзээнээс?" value={start} onChange={moveStart} time /></Field>
      <Field label="Хэзээ хүртэл?" error={errors.end}><DateField title="Хэзээ хүртэл?" value={end} onChange={(v) => { setEnd(v); setErrors({}); }} time /></Field>
      <Field label="Хаана харуулах вэ?"><Chips options={MODES} value={mode} onChange={setMode} /></Field>
      <Field label="Дүүрэг" error={errors.district}><Select title="Дүүрэг" options={DISTRICTS.map((d) => [d.name, d.name] as const)} value={district} onChange={(d) => { setDistrict(d); setErrors((e) => ({ ...e, district: '' })); }} /></Field>
      <Field label="Ямар арчилгаа хэрэгтэй вэ?" optional error={errors.note}><Input multiline value={note} onChangeText={(t) => { setNote(t); setErrors((e) => ({ ...e, note: '' })); }} maxLength={500} placeholder="Өдөрт 2 удаа хооллоно, оройд салхилуулна" /></Field>
      <Note icon="shield-check">Гэрийн хаяг, утас, гэр эзгүй гэдгээ бүү бичээрэй. Зөвхөн нэвтэрсэн хүмүүс зарыг харна.</Note>
      <Button label="Зар нийтлэх" icon="check" busy={busy} onPress={submit} />
      <T v="caption">Хөлстэй эсэхийг хоорондоо тохирно. PetFinder мөнгө авахгүй, дамжуулахгүй.</T>
    </Screen>
  );
}
