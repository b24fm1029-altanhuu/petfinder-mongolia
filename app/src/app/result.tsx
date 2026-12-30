import { useRouter } from 'expo-router';
import { View } from 'react-native';
import type { IconName } from '../components/icons';
import { Screen } from '../components/Screen';
import { Button, Card, Empty, Icon, ItemRow, Row, T } from '../components/ui';
import { useAiReady } from '../lib/ai';
import { shareText } from '../lib/share';
import { ageOf } from '../lib/format';
import { useStore } from '../lib/store';
import { color, useTheme } from '../theme';

const levels = () => ({
  1: ['Гэртээ ажиглаарай', color.mint, color.accent, color.card],
  2: ['Өнөөдөр эмчид үзүүлээрэй', color.orangeSoft, color.orangeText, color.orange],
  3: ['Яаралтай эмнэлэгт хүргээрэй', color.redSoft, color.red, color.card],
}) as const;
const ICONS: IconName[] = ['utensils', 'heart-pulse', 'triangle-alert', 'stethoscope', 'eye'];

export default function Result() {
  useTheme();
  const router = useRouter();
  const aiReady = useAiReady();
  const { symptom, pets } = useStore();
  const pet = pets.find((p) => p.id === symptom?.petId);
  if (!symptom || !pet) return <Screen tab="pets" title="Зөвлөгөө"><Empty icon="heart-pulse" title="Зөвлөгөө алга" text="Эхлээд шинж тэмдгээ сонгоно уу."><Button label="Шинж тэмдэг сонгох" onPress={() => router.replace('/symptom')} /></Empty></Screen>;

  const { symptoms, note, duration, water, result } = symptom;
  const [title, bg, fg, box] = levels()[result.lv as 1 | 2 | 3];
  const summary = `${pet.name}, ${ageOf(pet.born)}, ${pet.weight} кг. ${[...symptoms, note].filter(Boolean).join(', ')}. Үргэлжилсэн: ${duration.toLowerCase()}. Ус уух: ${water.toLowerCase()}.${pet.allergy ? ` Харшил: ${pet.allergy.toLowerCase()}.` : ''}`;
  const care = ['Цэвэр усыг бага багаар өгөх', 'Хүний эм өгөхгүй байх', symptoms.includes('Бөөлжих') ? 'Бөөлжилтийн тоо, өнгийг тэмдэглэх' : 'Шинж тэмдэг хувирах цагийг тэмдэглэх'];

  return (
    <Screen tab="pets" title="Зөвлөгөө" sub={symptoms.join(' · ') || note}>
      <Row style={{ backgroundColor: bg, borderRadius: 14, padding: 20, gap: 16 }}>
        <View style={{ width: 56, height: 56, borderRadius: 10, backgroundColor: box, alignItems: 'center', justifyContent: 'center' }}><Icon name={result.lv === 1 ? 'circle-check' : 'triangle-alert'} size={26} tint={result.lv === 2 ? color.onOrange : fg} /></View>
        <View style={{ flex: 1, gap: 4 }}>
          <T v="h2">{title}</T>
          <T v="small" c={fg}>{[symptoms.length ? `${symptoms.length} шинж тэмдэг илэрсэн` : 'Тайлбараар үнэлсэн', water === 'Бага' ? 'ус бага ууж байна' : water === 'Үгүй' ? 'ус уухгүй байна' : ''].filter(Boolean).join(', ')}.</T>
        </View>
      </Row>
      <Card title="Юунаас болсон байж болох вэ?">
        {result.ca.map(([name, text], i) => <ItemRow key={name} icon={ICONS[i % ICONS.length]!} title={name} text={text} />)}
        <T v="caption">Энэ бол онош биш. Малын эмчид үзүүлээрэй.</T>
      </Card>
      <Card title="Одоо юу хийх вэ?">{care.map((x) => <Row key={x}><Icon name="circle-check" /><T v="small" c={color.text} style={{ flex: 1 }}>{x}</T></Row>)}</Card>
      <Card title="Эмчид ингэж хэлээрэй">
        <T v="small">{summary}</T>
        <Button label="Илгээх" icon="share-2" kind="plain" onPress={() => shareText(summary)} />
      </Card>
      <Card title="Эдгээр илэрвэл шууд эмнэлэгт">{['Амьсгалахад хүндрэх', 'Цустай бөөлжих', 'Ухаан алдах, таталт'].map((x) => <Row key={x}><Icon name="triangle-alert" tint={color.red} /><T v="small" c={color.text}>{x}</T></Row>)}</Card>
      {result.lv === 3 ? <Button label="Яаралтай дугаарууд" icon="phone" kind="orange" onPress={() => router.push('/emergency')} /> : null}
      <Button label="Малын эмнэлэгт залгах" icon="stethoscope" onPress={() => router.push('/vets')} />
      {aiReady ? <Button label="PET AI-аас дэлгэрүүлж асуух" icon="sparkles" kind="soft" onPress={() => router.push({ pathname: '/ai', params: { q: summary } })} /> : null}
      <T v="caption">Энэ зөвлөгөөг AI биш, бэлэн дүрмээр гаргадаг.</T>
    </Screen>
  );
}
