import { useRouter } from 'expo-router';
import { Share, View } from 'react-native';
import type { IconName } from '../components/icons';
import { Screen } from '../components/Screen';
import { Button, Card, Empty, Icon, ItemRow, Row, T, toast } from '../components/ui';
import { ageOf } from '../lib/format';
import { useStore } from '../lib/store';
import { color } from '../theme';

const LEVELS = {
  1: ['Гэртээ ажиглаарай', color.mint, color.brand, color.card],
  2: ['Өнөөдөртөө эмчид үзүүлэхийг зөвлөж байна', color.orangeSoft, color.orangeText, color.orange],
  3: ['Яаралтай эмнэлэгт хүргээрэй', color.redSoft, color.red, '#F3C9C4'],
} as const;
const ICONS: IconName[] = ['utensils', 'heart-pulse', 'triangle-alert', 'stethoscope', 'eye'];

export default function Result() {
  const router = useRouter();
  const { symptom, pets } = useStore();
  const pet = pets.find((p) => p.id === symptom?.petId);
  if (!symptom || !pet) return <Screen tab="health" title="Шинжилгээний дүн"><Empty icon="heart-pulse" title="Дүн алга" text="Эхлээд шинж тэмдгээ сонгоно уу."><Button label="Шинж тэмдэг шалгах" onPress={() => router.replace('/symptom')} /></Empty></Screen>;

  const { symptoms, note, duration, water, result } = symptom;
  const [title, bg, fg, box] = LEVELS[result.lv as 1 | 2 | 3];
  const summary = `${pet.name}, ${ageOf(pet.born)}, ${pet.weight} кг. ${[...symptoms, note].filter(Boolean).join(', ')}. Үргэлжилсэн: ${duration.toLowerCase()}. Ус уух: ${water.toLowerCase()}.${pet.allergy ? ` Харшил: ${pet.allergy.toLowerCase()}.` : ''}`;
  const care = ['Цэвэр усыг бага багаар өгөх', 'Хүний эм өгөхгүй байх', symptoms.includes('Бөөлжих') ? 'Бөөлжилтийн тоо, өнгийг тэмдэглэх' : 'Шинж тэмдэг хувирах цагийг тэмдэглэх'];

  return (
    <Screen tab="health" title="Шинжилгээний дүн" sub={symptoms.join(' · ') || note}>
      <Row style={{ backgroundColor: bg, borderRadius: 14, padding: 20, gap: 16 }}>
        <View style={{ width: 56, height: 56, borderRadius: 10, backgroundColor: box, alignItems: 'center', justifyContent: 'center' }}><Icon name={result.lv === 1 ? 'circle-check' : 'triangle-alert'} size={26} tint={result.lv === 2 ? color.text : fg} /></View>
        <View style={{ flex: 1, gap: 4 }}>
          <T v="h2">{title}</T>
          <T v="small" c={fg}>{[symptoms.length ? `${symptoms.length} шинж тэмдэг илэрсэн` : 'Тайлбараар үнэлсэн', water === 'Бага' ? 'ус бага ууж байна' : water === 'Үгүй' ? 'ус уухгүй байна' : ''].filter(Boolean).join(', ')}.</T>
        </View>
      </Row>
      <Card title="Боломжит шалтгаан">
        {result.ca.map(([name, text], i) => <ItemRow key={name} icon={ICONS[i % ICONS.length]!} title={name} text={text} onPress={() => router.push({ pathname: '/chat', params: { q: `${name} гэж юу вэ? ${symptoms.join(', ')}` } })} />)}
        <T v="caption">Энэ бол онош биш, боломжит тайлбар юм.</T>
      </Card>
      <Card title="Гэртээ түр анхаарах">{care.map((x) => <Row key={x}><Icon name="circle-check" /><T v="small" c={color.text} style={{ flex: 1 }}>{x}</T></Row>)}</Card>
      <Card title="Эмчид хэлэх мэдээлэл">
        <T v="small">{summary}</T>
        <Button label="Хуулах, хуваалцах" icon="share-2" kind="plain" onPress={() => Share.share({ message: summary }).catch(() => toast('Энэ төхөөрөмж дээр хуваалцах боломжгүй байна.'))} />
      </Card>
      <Card title="Нэн даруй хүргэх шинж">{['Амьсгалахад хүндрэх', 'Цустай бөөлжих', 'Ухаан алдах, таталт'].map((x) => <Row key={x}><Icon name="triangle-alert" tint={color.red} /><T v="small" c={color.text}>{x}</T></Row>)}</Card>
      <Button label="Ойрын эмнэлэг олох" icon="stethoscope" onPress={() => router.push('/vets')} />
      <Button label="AI-аас дэлгэрүүлж асуух" icon="sparkles" kind="soft" onPress={() => router.push({ pathname: '/chat', params: { q: symptoms.join(', ') || note } })} />
      <T v="caption">Загварчилсан үнэлгээ: дүрмээр тооцдог, бодит AI загвар биш.</T>
    </Screen>
  );
}
