import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Badge, Button, Card, ItemRow, Photo, Row, StatTile, T, TextLink, toast, type Tone } from '../components/ui';
import { color } from '../theme';

type State = 'ok' | 'wait' | 'fake' | 'no';
const LABEL: Record<State, [string, Tone]> = { ok: ['Баталсан', 'mint'], wait: ['Хүлээгдэж буй', 'orange'], fake: ['Хуурамч байж болзошгүй', 'red'], no: ['Татгалзсан', 'red'] };
const start: { id: string; photo: string; name: string; text: string; state: State }[] = [
  { id: '1', photo: 'shi', name: 'Балт', text: 'Төөрсөн · Зайсан', state: 'ok' },
  { id: '2', photo: 'bri', name: 'Саарал муур', text: 'Олдсон · 13-р хороолол', state: 'wait' },
  { id: '3', photo: 'pug', name: 'Нэргүй зар', text: 'Зураг давхардсан', state: 'fake' },
];

/** Figma-гийн 25-р дэлгэцийн харагдац. Бодит админ эрх, өгөгдөлтэй холбоогүй. */
export default function Admin() {
  const router = useRouter();
  const [rows, setRows] = useState(start);
  const [chosen, setChosen] = useState('2');
  const decide = (state: State) => { setRows((r) => r.map((x) => (x.id === chosen ? { ...x, state } : x))); toast(state === 'ok' ? 'Баталлаа. Жишээ өгөгдөл.' : 'Татгалзлаа. Жишээ өгөгдөл.'); };
  return (
    <Screen tab="none" title="Админ самбар" sub="Жишээ өгөгдөл">
      <Row style={{ alignItems: 'stretch' }}><StatTile icon="users" value="1 240" label="Хэрэглэгч" /><StatTile icon="paw-print" value="1 860" label="Бүртгэлтэй амьтан" /></Row>
      <Row style={{ alignItems: 'stretch', marginTop: -8 }}><StatTile icon="flag" value="24" label="Идэвхтэй зар" /><StatTile icon="triangle-alert" value="6" label="Шалгах гомдол" /></Row>
      <Card title="Шалгах зарууд" right={<TextLink label="Бүгд" arrow onPress={() => router.dismissTo('/find')} />}>
        {rows.map((r) => (
          <Pressable key={r.id} accessibilityRole="button" accessibilityState={{ selected: chosen === r.id }} onPress={() => setChosen(r.id)}
            style={{ marginHorizontal: -8, padding: 8, borderRadius: 10, backgroundColor: chosen === r.id ? color.page : undefined }}>
            <Row>
              <Photo src={r.photo} style={{ width: 44, height: 44, borderRadius: 10 }} />
              <View style={{ flex: 1 }}><T v="smallBold">{r.name}</T><T v="caption">{r.text}</T></View>
              <View style={{ maxWidth: 130 }}><Badge center label={LABEL[r.state][0]} tone={LABEL[r.state][1]} /></View>
            </Row>
          </Pressable>
        ))}
        <Row><Button label="Батлах" icon="check" style={{ flex: 1 }} onPress={() => decide('ok')} /><Button label="Татгалзах" icon="x" kind="plain" style={{ flex: 1 }} onPress={() => decide('no')} /></Row>
      </Card>
      <Card title="Зарын төрөл">
        {([['Төөрсөн', 58, color.orange], ['Олдсон', 45, color.green], ['Үрчлүүлэх', 71, color.brand]] as const).map(([name, n, tint]) => (
          <Row key={name}><T v="caption" style={{ width: 76 }}>{name}</T><View style={{ flex: 1, height: 16, borderRadius: 4, backgroundColor: color.page }}><View style={{ width: `${n}%`, height: 16, borderRadius: 4, backgroundColor: tint }} /></View></Row>
        ))}
        <T v="caption">Харьцуулсан жишээ тоо</T>
      </Card>
      <Card title="Удирдлага">
        <ItemRow icon="stethoscope" title="Малын эмнэлэг" text="Мэдээлэл баталгаажуулах" onPress={() => router.push('/vets')} />
        <ItemRow icon="hand-heart" title="Хамгаалах байгууллага" text="Бүртгэл" onPress={() => router.push('/adopt')} />
        <ItemRow icon="triangle-alert" title="Гомдол, мэдээлэл" text="6 шинэ" onPress={() => toast('Гомдлын хэсэг сервертэй холбогдоход нээгдэнэ.')} />
      </Card>
    </Screen>
  );
}
