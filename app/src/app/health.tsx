import { useRouter } from 'expo-router';
import { Screen } from '../components/Screen';
import { Banner, Button, Card, Empty, ItemRow, Note, T, TextLink } from '../components/ui';
import { clinics } from '../data/samples';
import { daysLeft, formatDate, formatTime } from '../lib/format';
import { usePet, useStore } from '../lib/store';

export default function Health() {
  const router = useRouter();
  const pet = usePet();
  const visit = useStore().appointments.filter((a) => new Date(a.at).getTime() > Date.now()).sort((a, b) => a.at.localeCompare(b.at))[0];
  if (!pet) return <Screen tab="pets" title="Эрүүл мэнд"><Empty icon="heart-pulse" title="Эхлээд амьтнаа бүртгэнэ үү" text="Вакцин, эмчийн цагийг эндээс харна."><Button label="Амьтан бүртгэх" icon="plus" onPress={() => router.push('/pet-form')} /></Empty></Screen>;

  const reminders = pet.vaccines.filter((v) => v.next).sort((a, b) => a.next.localeCompare(b.next));
  const clinic = clinics.find((c) => c.id === visit?.clinic);
  const toPets = () => router.navigate('/pets');

  return (
    <Screen tab="pets" title="Эрүүл мэнд" sub={pet.name}>
      <Banner icon="heart-pulse" title="Бие нь муу байна уу?" text="Шинж тэмдгийг нь сонгоход юу хийхийг хэлнэ."
        action={<Button label="Шинж тэмдэг сонгох" kind="orange" onPress={() => router.push('/symptom')} />} />
      <Card title="Дараагийн вакцин">
        {reminders.map((v, i) => <ItemRow key={i} icon={v.kind === 'pill' ? 'pill' : 'syringe'} title={v.name} text={`${formatDate(v.next)} (${daysLeft(v.next)})`} onPress={toPets} />)}
        {reminders.length ? null : <><T v="small">Вакцин бүртгээгүй байна.</T><Button label="Нэмэх" icon="plus" kind="soft" onPress={toPets} /></>}
      </Card>
      <Card title="Эмчийн цаг">
        {visit && clinic ? (
          <>
            <ItemRow plain icon="stethoscope" title={clinic.name} text={`${formatDate(visit.at)}, ${formatTime(visit.at)}`} />
            <Button label="Дэлгэрэнгүй" icon="calendar" kind="soft" onPress={() => router.push(`/vet/${clinic.id}`)} />
          </>
        ) : <><T v="small">Авсан цаг алга.</T><Button label="Цаг авах" icon="calendar" kind="soft" onPress={() => router.push('/vets')} /></>}
      </Card>
      <Card title="Эмчид үзүүлсэн" right={<TextLink label="Бүгд" arrow onPress={toPets} />}>
        {pet.visits.slice(0, 2).map((v, i) => <ItemRow key={i} icon={i ? 'file-text' : 'stethoscope'} title={v.name} text={formatDate(v.date)} onPress={toPets} />)}
        {pet.visits.length ? null : <T v="small">Бүртгэл алга.</T>}
      </Card>
      <Note icon="shield-check">Энэ зөвлөгөө малын эмчийг орлохгүй.</Note>
    </Screen>
  );
}
