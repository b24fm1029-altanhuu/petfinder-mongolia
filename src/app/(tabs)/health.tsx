import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import { Screen } from '../../components/Screen';
import { Banner, Button, Card, Empty, ItemRow, Note, Row, T, TextLink } from '../../components/ui';
import { clinics } from '../../data/samples';
import { daysLeft, formatDate, formatTime, genitive } from '../../lib/format';
import { setDaily, useDaily, usePet, useStore } from '../../lib/store';
import { color } from '../../theme';
import { Status } from './pets';

const MOODS = [['Хоолны дуршил', ['Сайн', 'Муу', 'Идэхгүй']], ['Идэвх', ['Өндөр', 'Дунд', 'Сул']], ['Нойр', ['Хэвийн', 'Их', 'Бага']]] as const;

export default function Health() {
  const router = useRouter();
  const pet = usePet();
  const day = useDaily(pet?.id);
  const visit = useStore().appointments.filter((a) => new Date(a.at).getTime() > Date.now()).sort((a, b) => a.at.localeCompare(b.at))[0];
  if (!pet) return <Screen tab="health" root title="Эрүүл мэнд"><Empty icon="heart-pulse" title="Эхлээд амьтнаа бүртгэнэ үү" text="Вакцин, эмчийн цаг, өдөр тутмын төлөвийг эндээс хянана."><Button label="Амьтан бүртгэх" icon="plus" onPress={() => router.push('/pet-form')} /></Empty></Screen>;

  const reminders = pet.vaccines.filter((v) => v.next).sort((a, b) => a.next.localeCompare(b.next));
  const clinic = clinics.find((c) => c.id === visit?.clinic);
  const toPets = () => router.navigate('/pets');

  return (
    <Screen tab="health" root title="Эрүүл мэнд" sub={`${genitive(pet.name)} эрүүл мэндийн тойм`}>
      <Banner icon="sparkles" title="Бие нь тавгүй байна уу?" text="Шинж тэмдгийг сонгоход AI дараагийн алхмыг тайлбарлана."
        action={<Button label="Шинж тэмдэг шалгах" icon="heart-pulse" kind="orange" onPress={() => router.push('/symptom')} />} />
      <Card title="Өнөөдрийн төлөв" right={<Status petId={pet.id} />}>
        <Row style={{ alignItems: 'stretch' }}>
          {MOODS.map(([label, values], i) => (
            <Pressable key={label} accessibilityRole="button" accessibilityLabel={`${label}: ${values[day.mood[i]!] ?? 'тэмдэглээгүй'}`}
              onPress={() => setDaily(pet.id, { mood: day.mood.map((m, k) => (k === i ? (m + 1) % values.length : m)) })}
              style={{ flex: 1, padding: 12, gap: 4, borderRadius: 8, backgroundColor: color.page }}>
              <T v="caption" style={{ flex: 1 }}>{label}</T><T v="smallBold">{values[day.mood[i]!] ?? '—'}</T>
            </Pressable>
          ))}
        </Row>
        <T v="caption">Дарж өөрчилнө. Өдөр бүр шинээр эхэлнэ.</T>
      </Card>
      <Card title="Сануулга">
        {reminders.map((v, i) => <ItemRow key={i} icon={v.kind === 'pill' ? 'pill' : 'syringe'} title={v.name} text={`${formatDate(v.next)} · ${daysLeft(v.next)}`} onPress={toPets} />)}
        {reminders.length ? null : <><T v="small">Вакцин, туулгалтаа нэмбэл хугацааг нь сануулна.</T><Button label="Нэмэх" icon="plus" kind="soft" onPress={toPets} /></>}
      </Card>
      <Card title="Эмчийн цаг">
        {visit && clinic ? (
          <>
            <ItemRow plain icon="stethoscope" title={clinic.name} text={`${formatDate(visit.at)}, ${formatTime(visit.at)}`} />
            <Button label="Дэлгэрэнгүй" icon="calendar" kind="soft" onPress={() => router.push(`/vet/${clinic.id}`)} />
          </>
        ) : <><T v="small">Захиалсан цаг алга.</T><Button label="Цаг захиалах" icon="calendar" kind="soft" onPress={() => router.push('/vets')} /></>}
      </Card>
      <Card title="Эмчилгээний түүх" right={<TextLink label="Бүгд" arrow onPress={toPets} />}>
        {pet.visits.slice(0, 2).map((v, i) => <ItemRow key={i} icon={i ? 'file-text' : 'stethoscope'} title={v.name} text={formatDate(v.date)} onPress={toPets} />)}
        {pet.visits.length ? null : <T v="small">Бүртгэл алга.</T>}
      </Card>
      <Note icon="shield-check">AI нь малын эмчийг орлохгүй. Онош тавихгүй, эмийн тун заахгүй.</Note>
    </Screen>
  );
}
