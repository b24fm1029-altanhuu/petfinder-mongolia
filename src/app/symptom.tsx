import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, Card, Chips, Empty, Field, Input, Note, Photo, Row, T, toast } from '../components/ui';
import { triage } from '../lib/brain';
import { pickPhoto } from '../lib/photo';
import { setState, toggle, usePet } from '../lib/store';

const SYMPTOMS = ['Хоол идэхгүй', 'Бөөлжих', 'Суулгах', 'Нулимс гарах', 'Үс унах', 'Сульдах', 'Халуурах', 'Ханиах', 'Амьсгаадах', 'Загатнах', 'Арьс улайх', 'Алхаж чадахгүй'];

export default function Symptom() {
  const router = useRouter();
  const pet = usePet();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState('');
  const [duration, setDuration] = useState('Өнөөдөр');
  const [water, setWater] = useState('Тийм');
  if (!pet) return <Screen tab="health" title="Шинж тэмдэг шалгах"><Empty icon="heart-pulse" title="Эхлээд амьтнаа бүртгэнэ үү" text="Нас, харшлыг нь харгалзан зөвлөнө."><Button label="Амьтан бүртгэх" icon="plus" onPress={() => router.push('/pet-form')} /></Empty></Screen>;

  function analyse() {
    if (!chosen.length && !note.trim()) return toast('Ядаж нэг шинж тэмдэг сонгоно уу.');
    setState({ symptom: { petId: pet!.id, symptoms: chosen, note: note.trim(), duration, water, result: triage(chosen, duration, water, note) } });
    router.push('/result');
  }
  return (
    <Screen tab="health" title="Шинж тэмдэг шалгах" sub={`${pet.name} · ажиглагдсан бүхнийг сонгоно уу`}>
      <Card title="Юу ажиглагдсан бэ?"><Chips options={SYMPTOMS} value={chosen} onChange={(s) => setChosen((c) => toggle(c, s))} /></Card>
      <Card>
        <Field label="Нэмэлт тайлбар"><Input ref={input} icon="file-text" value={note} onChangeText={setNote} placeholder="2 удаа бөөлжсөн" /></Field>
        <Row>
          <Button label="Дуугаар" icon="mic" kind="soft" style={{ flex: 1 }} onPress={() => { input.current?.focus(); toast('Гарны микрофон дээр дарж ярихад бичвэр болно.'); }} />
          <Button label="Зураг" icon="camera" kind="soft" style={{ flex: 1 }} onPress={() => pickPhoto('library').then((p) => p && setPhoto(p), (e: Error) => toast(e.message))} />
        </Row>
        {photo ? <Row><Photo src={photo} style={{ width: 72, height: 72, borderRadius: 12 }} /><T v="caption" style={{ flex: 1 }}>Эмчид үзүүлэхэд зориулав. AI зургийг хараахан шинжилдэггүй.</T></Row> : null}
      </Card>
      <Card title="Хэр удаж байна вэ?">
        <Chips options={['Өнөөдөр', '1–2 хоног', '3+ хоног']} value={duration} onChange={setDuration} />
        <T v="h2">Ус ууж байна уу?</T>
        <Chips options={['Тийм', 'Бага', 'Үгүй']} value={water} onChange={setWater} />
      </Card>
      <Note icon="triangle-alert" tone="red">Амьсгаадах, таталт, хүчтэй цус алдалт илэрвэл хүлээлгүй яаралтай эмнэлэгт хүргээрэй.</Note>
      <Button label="AI-аар шинжлүүлэх" icon="sparkles" onPress={analyse} />
    </Screen>
  );
}
