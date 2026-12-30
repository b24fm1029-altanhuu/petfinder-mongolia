import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { WELCOME } from '../components/art';
import type { IconName } from '../components/icons';
import { Logo } from '../components/Logo';
import { Appear, Button, Icon, Row, T } from '../components/ui';
import { setGuest } from '../lib/guest';
import { supported } from '../lib/reminders';
import { color, themed, useTheme } from '../theme';

const POINTS: [IconName, string][] = [
  ['search', 'Алга болсон амьтны зар, газрын зураг'],
  ['syringe', 'Вакцин, эрүүл мэндийн дэвтэр'],
  ['stethoscope', 'Малын эмнэлгийн утас, хаяг'],
];

export default function Onboarding() {
  useTheme();
  const router = useRouter();
  const short = useWindowDimensions().height < 600;
  return (
    <View style={{ flex: 1, backgroundColor: '#153D32' }}>
      <StatusBar style="light" />
      <View style={{ flex: 1, minHeight: 160 }} accessible accessibilityLabel="Гэрийнхээ гадаа сууж буй нохой, муур">
        <SvgXml xml={WELCOME} width="100%" height="100%" preserveAspectRatio="xMidYMax slice" />
      </View>
      <SafeAreaView edges={['top']} style={s.brand} pointerEvents="none">
        <Row style={{ gap: 10 }}><Logo size={30} light /><T v="h2" c="#FFFFFF">PetFinder</T></Row>
      </SafeAreaView>
      <SafeAreaView edges={['bottom']} style={s.panel}>
        <Appear>
          <T v="h1" accessibilityRole="header">Амьтнаа гэрт нь хамт хүргэе</T>
        </Appear>
        {short ? null : <View style={{ gap: 8 }}>
          {POINTS.map(([icon, text], i) => <Appear key={text} index={i + 1}><Row><Icon name={icon} size={20} /><T v="small" style={{ flex: 1 }}>{text}</T></Row></Appear>)}
        </View>}
        <View style={{ gap: 4 }}>
          <Button label="Эхлэх" onPress={() => { setGuest(true); router.replace('/'); }} />
          <Button label="Нэвтрэх эсвэл бүртгүүлэх" kind="plain" onPress={() => router.push('/register')} />
        </View>
        <T v="caption" style={{ textAlign: 'center' }}>Бүртгэлгүйгээр үзэж болно{supported ? '' : ' · Туршилтын хувилбар'}</T>
      </SafeAreaView>
    </View>
  );
}

const s = themed(() => ({
  brand: { position: 'absolute', left: 20, top: 16 },
  panel: { marginTop: -24, padding: 24, paddingBottom: 16, gap: 16, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: color.page },
}));
