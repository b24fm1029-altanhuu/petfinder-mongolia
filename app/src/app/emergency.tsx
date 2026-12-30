import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, Card, Icon, Row, T, TextLink } from '../components/ui';
import { call, HOUSE_CALLS, VETS } from '../lib/vets';
import { color, themed, useTheme } from '../theme';

const SIGNS = ['Амьсгаадах, амьсгалж чадахгүй байх', 'Татах, ухаан алдах', 'Их цус алдах, машинд дайрагдах', 'Хорт зүйл идсэн байх', 'Гэдэс нь хатуурч хөөх', 'Шээж чадахгүй байх, ялангуяа эр муур'];
const MEANWHILE = ['Дулаан, нам гүм газар хэвтүүл', 'Цус гарвал цэвэр даавуугаар дарж барь', 'Хүний эм бүү өг, хүчээр бүү бөөлжүүл', 'Идсэн зүйлийнхээ сав, шошгыг аваад яв'];

export default function Emergency() {
  useTheme();
  const router = useRouter();
  const phones = [...HOUSE_CALLS, ...VETS.filter((v) => !v.visits)];
  return (
    <Screen title="Яаралтай тусламж">
      <View style={s.red}>
        <T v="h2" c={color.red}>Эдгээрийн нэг нь байвал яг одоо залга</T>
        {SIGNS.map((x) => <Row key={x} style={{ gap: 10, alignItems: 'flex-start' }}><Icon name="triangle-alert" size={18} tint={color.red} /><T v="small" c={color.text} style={{ flex: 1 }}>{x}</T></Row>)}
      </View>
      <Card title="Залгах">
        <T v="small">Авахгүй бол дараагийнх руу нь шууд залгаарай. Шөнө хаалттай байж болно.</T>
        {phones.map((v) => (
          <View key={v.name} style={{ gap: 8 }}>
            <View><T v="bold">{v.name}</T><T v="caption">{v.visits ? 'Дуудлагаар гэрт очдог' : v.hours ?? v.address}</T></View>
            <Row style={{ gap: 8 }}>{v.phones.map((p) => <Button key={p} label={p} icon="phone" kind={v.visits ? 'primary' : 'soft'} style={{ flex: 1 }} onPress={() => call(p)} />)}</Row>
          </View>
        ))}
        <T v="caption">Дугааруудыг нийтийн лавлахаас авсан. Эдгээр эмнэлэг PetFinder-ийн хамтрагч биш.</T>
      </Card>
      <Card title="Эмчид хүрэх хүртэл">
        {MEANWHILE.map((x) => <Row key={x} style={{ alignItems: 'flex-start' }}><Icon name="circle-check" size={20} /><T v="small" c={color.text} style={{ flex: 1 }}>{x}</T></Row>)}
      </Card>
      <Card title="Яаралтай биш үү?">
        <T v="small">Шинж тэмдэг, зургаа нэг мессеж болгоод эмчид илгээж болно.</T>
        <Button label="Эмчид бичих" icon="send" kind="soft" onPress={() => router.push('/ask-vet')} />
        <TextLink label="Эмнэлгүүдийн хаяг, газрын зураг" arrow onPress={() => router.push('/vets')} />
      </Card>
    </Screen>
  );
}

const s = themed(() => ({ red: { padding: 20, gap: 10, borderRadius: 14, backgroundColor: color.redSoft } }));
