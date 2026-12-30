import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Photo, Row, T } from '../components/ui';
import { supported } from '../lib/reminders';
import { color, themed, useTheme } from '../theme';

const PAGES: { photo: string; title: string; text: string }[] = [
  { photo: 'hero', title: 'Алга болсон амьтнаа ол', text: 'Зар оруулбал ойролцоох хүмүүст харагдаж, тантай шууд бичилцэнэ.' },
  { photo: 'leo', title: 'Вакциныг нь бүү март', text: supported ? 'Хугацаа нь болоход утас тань сануулна.' : 'Хийлгэсэн, дараагийн өдрийг нь нэг дор хадгална.' },
  { photo: 'gin', title: 'Амьтан олсон уу?', text: 'Зураг, газрыг нь оруулаад эзнийг нь олоход туслаарай.' },
];

export default function Onboarding() {
  useTheme();
  const router = useRouter();
  const [i, setI] = useState(0);
  const page = PAGES[i]!;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.page, padding: 20, gap: 24 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Дараагийн зураг" onPress={() => setI((i + 1) % PAGES.length)} style={s.stage}>
        <Photo src={page.photo} style={{ flex: 1, borderRadius: 24 }} />
      </Pressable>
      <Row style={{ gap: 8 }}>
        {PAGES.map((_, k) => <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${k + 1}-р хуудас`} hitSlop={12} onPress={() => setI(k)} style={{ height: 8, width: k === i ? 28 : 8, borderRadius: 4, backgroundColor: k === i ? color.brand : color.greenSoft }} />)}
      </Row>
      <View style={{ gap: 16 }}>
        <T v="display" accessibilityRole="header">{page.title}</T>
        <T c={color.muted}>{page.text}</T>
        {supported ? null : <T v="caption">Туршилтын хувилбар</T>}
      </View>
      <View style={{ gap: 8 }}>
        <Button label="Эхлэх" icon="arrow-right" onPress={() => router.push('/register')} />
        <Button label="Надад бүртгэл бий" kind="plain" onPress={() => router.push('/login')} />
      </View>
    </SafeAreaView>
  );
}

const s = themed(() => ({
  stage: { flex: 1, minHeight: 200, maxHeight: 460 },
}));
