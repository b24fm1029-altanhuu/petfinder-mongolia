import { useRouter } from 'expo-router';
import { Share } from 'react-native';
import { Screen } from '../components/Screen';
import { Banner, Button, Card, Empty, ItemRow, Note, T, TextLink, toast } from '../components/ui';
import { petRecord } from '../lib/ai';
import { daysLeft, formatDate } from '../lib/format';
import { usePet } from '../lib/store';
import { useTheme } from '../theme';

export default function Health() {
  useTheme();
  const router = useRouter();
  const pet = usePet();
  if (!pet) return <Screen tab="pets" title="Эрүүл мэнд"><Empty icon="heart-pulse" title="Эхлээд амьтнаа бүртгэнэ үү" text="Вакцин, үзлэгийг эндээс харна."><Button label="Амьтан бүртгэх" icon="plus" onPress={() => router.push('/pet-form')} /></Empty></Screen>;

  const reminders = pet.vaccines.filter((v) => v.next).sort((a, b) => a.next.localeCompare(b.next));
  const toPets = () => router.navigate('/pets');

  return (
    <Screen tab="pets" title="Эрүүл мэнд" sub={pet.name}>
      <Banner icon="heart-pulse" title="Бие нь муу байна уу?" text="Шинж тэмдгийг нь сонгоход юу хийхийг хэлнэ."
        action={<Button label="Шинж тэмдэг сонгох" kind="orange" onPress={() => router.push('/symptom')} />} />
      <Card title="Дараагийн вакцин">
        {reminders.map((v, i) => <ItemRow key={i} icon={v.kind === 'pill' ? 'pill' : 'syringe'} title={v.name} text={`${formatDate(v.next)} (${daysLeft(v.next)})`} onPress={toPets} />)}
        {reminders.length ? null : <><T v="small">Вакцин бүртгээгүй байна.</T><Button label="Нэмэх" icon="plus" kind="soft" onPress={toPets} /></>}
        <TextLink label="Ямар вакцин хэзээ хийлгэх вэ?" arrow onPress={() => router.push('/vaccines')} />
      </Card>
      <Button label="Малын эмнэлэгт залгах" icon="stethoscope" kind="soft" onPress={() => router.push('/vets')} />
      <Card title="Эмчид үзүүлсэн" right={<TextLink label="Бүгд" arrow onPress={toPets} />}>
        {pet.visits.slice(0, 2).map((v, i) => <ItemRow key={i} icon={i ? 'file-text' : 'stethoscope'} title={v.name} text={formatDate(v.date)} onPress={toPets} />)}
        {pet.visits.length ? null : <T v="small">Бүртгэл алга.</T>}
      </Card>
      <Card title="Эмчид илгээх">
        <T v="small">Нас, жин, харшил, вакциныг нь нэг мессеж болгоно. Таны нэр, утас орохгүй.</T>
        <Button label="Илгээх" icon="share-2" kind="soft" onPress={() => { Share.share({ message: petRecord(pet) }).catch(() => toast('Энэ төхөөрөмж дээр хуваалцах боломжгүй байна.')); }} />
      </Card>
      <Note icon="shield-check">Энэ зөвлөгөө малын эмчийг орлохгүй.</Note>
    </Screen>
  );
}
