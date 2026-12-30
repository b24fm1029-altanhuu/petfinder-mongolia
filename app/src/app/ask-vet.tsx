import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { PhotoField } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Button, Card, Chips, Field, Input, Note, T, toast } from '../components/ui';
import { petRecord } from '../lib/ai';
import { openCase, useAppVets } from '../lib/cases';
import { useGate } from '../lib/guest';
import { shareText } from '../lib/share';
import { sharePhoto } from '../lib/shareImage';
import { toggle, useStore } from '../lib/store';
import { SYMPTOMS, triage } from '../lib/triage';
import { HOUSE_CALLS, sms } from '../lib/vets';
import { useTheme } from '../theme';

/** Шинж тэмдэг, зургийг нэг мессеж болгоод эмчид илгээнэ. */
export default function AskVet() {
  useTheme();
  const router = useRouter();
  const { pets, petId } = useStore();
  const { signedIn } = useGate();
  const { vets } = useAppVets();
  const [pet, setPet] = useState(petId || pets[0]?.id || '');
  const [animal, setAnimal] = useState('Нохой');
  const [signs, setSigns] = useState<string[]>([]);
  const [since, setSince] = useState('Өнөөдөр');
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState('');
  const urgent = triage(signs, since, '', note).lv === 3;
  const mine = pets.find((p) => p.id === pet);

  const text = [
    'Сайн байна уу. Амьтны маань бие муу байна, зөвлөгөө өгнө үү.',
    mine ? petRecord(mine) : `Төрөл: ${animal}`,
    signs.length ? `Шинж тэмдэг: ${signs.join(', ').toLowerCase()}` : '',
    `Хэзээнээс: ${since.toLowerCase()}`,
    note.trim() && `Тайлбар: ${note.trim()}`,
  ].filter(Boolean).join('\n');

  /** Юу ч бичээгүй бол илгээхгүй. */
  const send = (name: string, work: () => unknown) => async () => {
    if (!signs.length && !note.trim()) return toast('Ядаж нэг шинж тэмдэг сонгох, эсвэл тайлбар бичнэ үү.', true);
    setBusy(name);
    try { await work(); } catch (e) { toast((e as Error).message === 'unavailable' ? 'Энэ төхөөрөмж дээр хуваалцах боломжгүй байна.' : (e as Error).message, true); }
    setBusy('');
  };

  return (
    <Screen title="Эмчид бичих">
      {urgent ? (
        <View style={{ gap: 12 }}>
          <Note icon="triangle-alert" tone="red">Энэ яаралтай шинж тэмдэг. Бичихээс өмнө эмч рүү залгаарай.</Note>
          <Button label="Яаралтай дугаарууд" icon="phone" onPress={() => router.push('/emergency')} />
        </View>
      ) : null}
      <Field label="Аль амьтан бэ?">
        {pets.length ? <Chips options={[...pets.map((p) => [p.id, p.name] as const), ['', 'Өөр амьтан'] as const]} value={pet} onChange={setPet} /> : null}
        {mine ? null : <Chips options={['Нохой', 'Муур']} value={animal} onChange={setAnimal} />}
      </Field>
      <Field label="Шинж тэмдэг"><Chips options={SYMPTOMS} value={signs} onChange={(x) => setSigns((c) => toggle(c, x))} /></Field>
      <Field label="Хэзээнээс?"><Chips options={['Өнөөдөр', '1–2 хоног', '3+ хоног']} value={since} onChange={setSince} /></Field>
      <Field label="Тайлбар" optional><Input multiline value={note} onChangeText={setNote} maxLength={500} placeholder="Өглөөнөөс хойш 2 удаа бөөлжсөн" /></Field>
      <PhotoField height={130} photo={photo} onChange={setPhoto} title="Зураг нэмэх" text="Шарх, нүд, арьсыг ойроос" />
      <Card title="Илгээх">
        {signedIn ? vets.map((v) => <Button key={v.id} label={`${v.name}: апп дотроос асуух`} icon="message-circle" busy={busy === v.id} onPress={send(v.id, async () => router.replace(`/case/${await openCase(v.id, text, photo)}`))} />) : null}
        {HOUSE_CALLS.flatMap((v) => v.phones.slice(0, 1).map((p) => <Button key={p} label={`${v.name}: мессеж бичих`} icon="send" busy={busy === p} onPress={send(p, () => sms(p, text))} />))}
        <Button label="Өөр эмчид, чатаар илгээх" icon="share-2" kind="soft" busy={busy === 'share'} onPress={send('share', () => shareText(text))} />
        {photo ? <Button label="Зургийг илгээх" icon="image" kind="soft" busy={busy === 'photo'} onPress={send('photo', () => sharePhoto(photo, text, 'Эмчид илгээх'))} /> : null}
        <T v="caption">Мессеж тань таны утаснаас явна. PetFinder хариуг нь баталж чадахгүй тул удвал залгаарай.</T>
      </Card>
    </Screen>
  );
}
