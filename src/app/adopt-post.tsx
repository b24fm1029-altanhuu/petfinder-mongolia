import { useRouter } from 'expo-router';
import { useState } from 'react';
import { PhotosField } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Button, Card, Chips, Field, Input, Note, Row, Select, T, Toggle, toast } from '../components/ui';
import { adKindName, type Ad, type AdKind } from '../data/samples';
import { DISTRICTS } from '../lib/geo';
import { addEvent, getState, setState, toggle } from '../lib/store';
import type { Species } from '../lib/types';

type Draft = { kind: AdKind; photos: string[]; name: string; age: string; species: Species; health: string[]; why: string; price: string; permit: string; place: string; hide: boolean; verified: boolean };
const blank = (): Draft => ({
  kind: 'adopt', photos: [], name: '', age: '', species: 'cat', health: [], why: '', price: '', permit: '',
  place: getState().user?.district ?? DISTRICTS[0]!.name, hide: true, verified: true,
});

export default function AdoptPost() {
  const router = useRouter();
  const [f, setF] = useState<Draft>(() => ({ ...blank(), ...(getState().draft as Partial<Draft> | null) }));
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const set = (patch: Partial<Draft>) => {
    setF((x) => ({ ...x, ...patch }));
    setErrors((e) => ({ ...e, ...Object.fromEntries(Object.keys(patch).map((k) => [k, ''])) }));
  };
  const animal = f.kind !== 'goods' && f.kind !== 'service';
  const need = animal ? 3 : 1;

  function submit() {
    const bad: typeof errors = {};
    if (f.photos.length < need) bad.photos = `${need}-аас доошгүй зураг оруулна уу.`;
    if (!f.name.trim()) bad.name = animal ? 'Нэрийг бичнэ үү.' : 'Гарчгийг бичнэ үү.';
    if (f.kind === 'sale' && !f.permit.trim()) bad.permit = 'Зөвшөөрлийн дугаар шаардлагатай.';
    const price = Number(f.price.replace(/\D/g, ''));
    if (f.kind === 'sale' && !price) bad.price = 'Үнээ бичнэ үү.';
    setErrors(bad);
    const first = Object.values(bad)[0];
    if (first) return toast(first);
    const ad: Ad = {
      id: `u${Date.now()}`, kind: f.kind, title: animal && f.age.trim() ? `${f.name.trim()}, ${f.age.trim()}` : f.name.trim(), price: animal && f.kind !== 'sale' ? 0 : price,
      place: f.place, photo: f.photos[0]!, photos: f.photos, boost: '', at: new Date().toISOString(), mine: true, pending: f.kind === 'sale',
      about: [f.health.length && f.health.join(', '), f.why.trim(), f.kind === 'sale' && `Зөвшөөрөл: ${f.permit.trim()}`].filter(Boolean).join('. '),
    };
    setState((s) => ({ ads: [ad, ...s.ads], draft: null }));
    addEvent({ icon: 'megaphone', title: f.kind === 'sale' ? 'Зар шалгалтад орлоо' : 'Зар нэмэгдлээ', text: ad.title, to: `/ad/${ad.id}` });
    toast('Зар энэ утсанд хадгалагдлаа.');
    router.replace(`/vip?id=${ad.id}`);
  }
  return (
    <Screen tab="find" title="Зар оруулах" sub="Нийтлэх үнэгүй, онцлох нь сонголтоор" action={null}>
      <PhotosField photos={f.photos} onChange={(photos) => set({ photos })} error={errors.photos} title={`${need}-аас доошгүй зураг оруулах`} text="Тод, гэрэлтэй зураг илүү их анхаарал татна" />
      <Card title="Зарын төрөл">
        <Chips options={Object.entries(adKindName) as [AdKind, string][]} value={f.kind} onChange={(kind) => set({ kind })} />
        <Note icon="shield-check" tone="orange">Амьтан зарах бол үржүүлгийн зөвшөөрлийн дугаар шаардана. Шалгасны дараа нийтэлнэ.</Note>
        {f.kind === 'sale' ? <Field label="Зөвшөөрлийн дугаар" error={errors.permit}><Input icon="file-text" bad={!!errors.permit} value={f.permit} onChangeText={(permit) => set({ permit })} placeholder="Үржүүлгийн зөвшөөрөл" /></Field> : null}
      </Card>
      <Card title={animal ? 'Амьтны мэдээлэл' : 'Зарын мэдээлэл'}>
        <Field label={animal ? 'Нэр' : 'Гарчиг'} error={errors.name}><Input icon={animal ? 'paw-print' : 'tag'} bad={!!errors.name} value={f.name} onChangeText={(name) => set({ name })} placeholder={animal ? 'Шаргал' : 'Нохой салхилуулна'} /></Field>
        {animal ? (
          <>
            <Field label="Нас"><Input icon="calendar" value={f.age} onChangeText={(age) => set({ age })} placeholder="8 сар" /></Field>
            <Field label="Төрөл"><Chips options={[['dog', 'Нохой'], ['cat', 'Муур']] as const} value={f.species} onChange={(species) => set({ species })} /></Field>
            <Field label="Эрүүл мэнд"><Chips options={['Вакцинтай', 'Чиптэй', 'Ариутгасан', 'Мэдэхгүй']} value={f.health} onChange={(x) => set({ health: x === 'Мэдэхгүй' ? (f.health.includes(x) ? [] : [x]) : toggle(f.health.filter((h) => h !== 'Мэдэхгүй'), x) })} /></Field>
          </>
        ) : null}
        {animal && f.kind !== 'sale' ? null : <Field label="Үнэ, ₮" error={errors.price}><Input icon="tag" bad={!!errors.price} keyboardType="number-pad" value={f.price} onChangeText={(price) => set({ price })} placeholder="15000" /></Field>}
        <Field label={f.kind === 'adopt' ? 'Яагаад үрчлүүлж байгаа вэ?' : 'Тайлбар'}><Input icon="file-text" value={f.why} onChangeText={(why) => set({ why })} placeholder={f.kind === 'adopt' ? 'Харшил гарсан тул' : 'Дэлгэрэнгүй бичнэ үү'} /></Field>
      </Card>
      <Card title="Холбоо, хугацаа">
        <Field label="Байршил" hint="Яг хаягийг харуулахгүй"><Select title="Байршил" options={DISTRICTS.map((d) => [d.name, `${d.name} дүүрэг`] as const)} value={f.place} onChange={(place) => set({ place })} /></Field>
        <Row><T v="smallBold" style={{ flex: 1 }}>Утасны дугаар нуух</T><Toggle label="Утасны дугаар нуух" on={f.hide} onChange={(hide) => set({ hide })} /></Row>
        <Row><T v="smallBold" style={{ flex: 1 }}>Зөвхөн баталгаатай хэрэглэгч</T><Toggle label="Зөвхөн баталгаатай хэрэглэгч" on={f.verified} onChange={(verified) => set({ verified })} /></Row>
        <Note icon="clock">14 хоног тутам сануулна. Хариу өгөхгүй бол зар автоматаар хаагдана.</Note>
      </Card>
      <Button label="Зар нийтлэх" icon="send" onPress={submit} />
      <Button label="Ноорог хадгалах" kind="soft" onPress={() => { setState({ draft: f }); toast('Ноорог хадгалагдлаа.'); }} />
      <T v="caption">Зарын сервер холбогдоогүй тул зар зөвхөн таны утсанд харагдана.</T>
    </Screen>
  );
}
