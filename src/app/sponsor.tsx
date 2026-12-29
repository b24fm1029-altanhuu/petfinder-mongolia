import { useRouter } from 'expo-router';
import { useState } from 'react';
import { SponsorCard } from '../components/pieces';
import { Screen, useBack } from '../components/Screen';
import { Button, Card, Field, Icon, Input, ItemRow, Note, Row, Select, Sheet, T, Toggle, toast } from '../components/ui';
import { addEvent } from '../lib/store';
import { color } from '../theme';

export default function Sponsor() {
  const router = useRouter();
  const goBack = useBack();
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [term, setTerm] = useState('1 сар');
  const [give, setGive] = useState(true);
  const [done, setDone] = useState(false);
  function submit() {
    if (!name.trim() || !title.trim()) return toast('Байгууллагын нэр, зарын гарчгаа бичнэ үү.');
    addEvent({ icon: 'award', title: 'Ивээн тэтгэх хүсэлт тэмдэглэлээ', text: `${name.trim()} · ${term}`, to: '/sponsor' });
    setDone(true);
  }
  return (
    <Screen tab="none" title="Алтан ивээн тэтгэгч" sub="Байгууллагад зориулсан" action={null}>
      <SponsorCard title={title.trim() || 'Танай зар ийм харагдана'} text={name.trim() || 'Лого, нэг гарчиг, нэг өгүүлбэр'} to={null} />
      <Card title="Хаана гарах вэ?">
        <ItemRow icon="house" title="Нүүр хуудас" text="Өдөрт нэг хэрэглэгчид 2-оос илүүгүй" onPress={() => router.dismissTo('/')} />
        <ItemRow icon="store" title="Дэлгүүр" text="Ангиллын дээд хэсэгт" onPress={() => router.push('/shop')} />
        <ItemRow icon="heart" title="Үрчлэлт" text="Жагсаалтын төгсгөлд" onPress={() => router.push('/adopt')} />
      </Card>
      <Card title="Хаана хэзээ ч гарахгүй вэ?">
        {['Яаралтай тусламж', 'AI эрүүл мэндийн зөвлөгөө', 'Төөрсөн амьтны хайлтын үр дүн'].map((x) => <Row key={x}><Icon name="x" tint={color.red} /><T v="smallBold" style={{ flex: 1 }}>{x}</T></Row>)}
        <T v="small">Зар бүр «Алтан ивээн тэтгэгч · Зар» шошготой байна.</T>
      </Card>
      <Card title="Хүсэлт илгээх">
        <Field label="Байгууллагын нэр"><Input icon="store" value={name} onChangeText={setName} placeholder="Жишээ ХХК" /></Field>
        <Field label="Зарын гарчиг" hint="40 тэмдэгт хүртэл"><Input icon="megaphone" value={title} onChangeText={setTitle} maxLength={40} placeholder="Өвлийн хоолны санал" /></Field>
        <Field label="Хугацаа"><Select title="Хугацаа" options={['1 сар', '3 сар', '6 сар'].map((x) => [x, x] as const)} value={term} onChange={setTerm} /></Field>
        <Row><T v="smallBold" style={{ flex: 1 }}>Орлогын хэсгийг асрах байранд</T><Toggle label="Орлогын хэсгийг асрах байранд" on={give} onChange={setGive} /></Row>
        <Note icon="file-text" tone="orange">Үнийг үзэлт, хугацаанаас хамааруулж тохиролцоно.</Note>
        <Button label="Санал авах" icon="send" onPress={submit} />
      </Card>
      <Sheet open={done} onClose={() => { setDone(false); goBack(); }} title="Хүсэлтийг тэмдэглэлээ">
        <Note>Сервер холбогдоогүй тул хүсэлт илгээгдээгүй, зөвхөн энэ утсанд хадгалагдлаа.</Note>
        <Button label="Ойлголоо" onPress={() => { setDone(false); goBack(); }} />
      </Sheet>
    </Screen>
  );
}
