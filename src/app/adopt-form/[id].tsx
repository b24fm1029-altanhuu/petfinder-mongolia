import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Screen, useBack } from '../../components/Screen';
import { Button, Card, Chips, Empty, Field, Icon, Input, Note, Row, Select, Sheet, T, toast } from '../../components/ui';
import { adoptables } from '../../data/samples';
import { speciesName } from '../../lib/format';
import { addEvent, setState, toggle, useStore } from '../../lib/store';
import { color } from '../../theme';

const PROMISES = ['Вакцин, чипийг хугацаанд нь хийлгэнэ', 'Боломжгүй болвол гудамжинд хаяхгүй, апп дээр мэдэгдэнэ', '30 хоногийн дараа зураг, мэдээлэл илгээнэ'];

export default function AdoptForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const goBack = useBack();
  const { saved } = useStore();
  const a = adoptables.find((x) => x.id === id);
  const [home, setHome] = useState('Орон сууц');
  const [owns, setOwns] = useState('Өөрийн байр');
  const [who, setWho] = useState<string[]>([]);
  const [past, setPast] = useState('');
  const [hours, setHours] = useState('');
  const [sitter, setSitter] = useState('');
  const [agreed, setAgreed] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  if (!a) return <Screen tab="find" title="Үрчлэх хүсэлт"><Empty icon="heart" title="Амьтан олдсонгүй" text="Жагсаалт руу буцна уу." /></Screen>;

  const filled = [true, true, who.length > 0, !!past, !!hours.trim(), !!sitter.trim(), agreed.length === 3];
  const percent = Math.round((filled.filter(Boolean).length / filled.length) * 100);
  const step = !who.length || !past ? 1 : !hours.trim() || !sitter.trim() ? 2 : 3;

  function submit() {
    if (percent < 100) return toast(agreed.length < 3 && step === 3 ? 'Гурван амлалтыг уншаад зөвшөөрнө үү.' : 'Бүх асуултад хариулна уу.');
    setState((s) => ({ adoptRequests: toggle(s.adoptRequests.filter((x) => x !== id), id) }));
    addEvent({ icon: 'heart', title: 'Үрчлэх хүсэлт бөглөлөө', text: a!.name, to: `/adopt/${id}` });
    setDone(true);
  }
  return (
    <Screen tab="find" title="Үрчлэх хүсэлт" sub={`${a.name} · ${speciesName[a.species]} · ${a.age}`}
      action={{ icon: 'heart', label: 'Хадгалах', dot: saved.includes(id), onPress: () => { setState((s) => ({ saved: toggle(s.saved, id) })); toast(saved.includes(id) ? 'Хадгалснаас хаслаа.' : 'Хадгаллаа.'); } }}>
      <View style={{ gap: 8 }}>
        <Row><T v="smallBold" style={{ flex: 1 }}>{step}-р алхам, нийт 3</T><T v="smallBold" c={color.brand}>{percent}%</T></Row>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: color.mint }}><View style={{ height: 8, borderRadius: 4, width: `${percent}%`, backgroundColor: color.green }} /></View>
      </View>
      <Card title="Таны орчин">
        <Field label="Сууцны төрөл"><Select title="Сууцны төрөл" options={['Орон сууц', 'Хашаа байшин', 'Гэр'].map((x) => [x, x] as const)} value={home} onChange={setHome} /></Field>
        <Field label="Өмчлөл"><Select title="Өмчлөл" options={['Өөрийн байр', 'Түрээсийн байр'].map((x) => [x, x] as const)} value={owns} onChange={setOwns} /></Field>
        <Field label="Гэрт хэн байдаг вэ?"><Chips options={['Бага насны хүүхэд', 'Өөр муур', 'Нохой', 'Насанд хүрэгчид']} value={who} onChange={(x) => setWho((w) => toggle(w, x))} /></Field>
        <Field label="Амьтан тэжээж байсан уу?"><Chips options={['Анх удаа', '1–3 жил', '3 жилээс дээш']} value={past} onChange={setPast} /></Field>
      </Card>
      <Card title="Өдөр тутам">
        <Field label="Өдөрт хэдэн цаг ганцаараа үлдэх вэ?"><Input icon="clock" value={hours} onChangeText={setHours} placeholder="5 цаг" /></Field>
        <Field label="Аялахад хэн харах вэ?"><Input icon="users" value={sitter} onChangeText={setSitter} placeholder="Эгч" /></Field>
      </Card>
      <Card title="Амлалт">
        {PROMISES.map((p) => {
          const on = agreed.includes(p);
          return (
            <Pressable key={p} accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => setAgreed((x) => toggle(x, p))}>
              <Row>{on ? <Icon name="circle-check" /> : <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: color.green }} />}<T v="small" c={color.text} style={{ flex: 1 }}>{p}</T></Row>
            </Pressable>
          );
        })}
        <Note icon="message-circle">Хариуцагч таны хариултыг уншаад 3 хоногт хариу өгнө.</Note>
      </Card>
      <Button label="Хүсэлт илгээх" icon="send" onPress={submit} />
      <Button label="Буцах" kind="soft" onPress={goBack} />
      <Sheet open={done} onClose={() => { setDone(false); router.dismissTo('/adopt'); }} title="Хүсэлт бөглөгдлөө">
        <Note>{a.name} жишээ амьтан, байгууллага холбогдоогүй тул хүсэлт зөвхөн таны утсанд хадгалагдлаа.</Note>
        <Button label="Ойлголоо" onPress={() => { setDone(false); router.dismissTo('/adopt'); }} />
      </Sheet>
    </Screen>
  );
}
