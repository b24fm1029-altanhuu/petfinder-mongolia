import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { IconName } from '../components/icons';
import { Button, Icon, Photo, Row, T } from '../components/ui';
import { color, shadow } from '../theme';

const PAGES: { photo: string; top: [IconName, string]; low: [IconName, string]; title: string; text: string }[] = [
  { photo: 'hero', top: ['sparkles', 'AI тохирол олдлоо'], low: ['map-pin', 'Зайсанд харагдсан'], title: 'Төөрсөн амьтнаа хамтдаа олъё', text: 'Зар оруулахад олдсон амьтдын зартай харьцуулж, төстэйг нь харуулна.' },
  { photo: 'leo', top: ['syringe', 'Вакцины хугацаа'], low: ['utensils', 'Хооллох цаг боллоо'], title: 'Амьтнаа өдөр бүр анхаарна', text: 'Хоол, ус, вакцин, эмчийн цагийг нэг дороос хянаж, сануулга авна.' },
  { photo: 'gin', top: ['heart', 'Шинэ гэр хайж байна'], low: ['siren', 'Яаралтай тусламж'], title: 'Шинэ гэр, хэрэгтэй тусламж', text: 'Амьтан үрчлэх, үрчлүүлэх, бэртсэн амьтанд хамгийн ойр хүн туслах боломжтой.' },
];

export default function Onboarding() {
  const router = useRouter();
  const [i, setI] = useState(0);
  const page = PAGES[i]!;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.page, padding: 20, gap: 24 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Дараагийн зураг" onPress={() => setI((i + 1) % PAGES.length)} style={s.stage}>
        <Photo src={page.photo} style={{ flex: 1, borderRadius: 10 }} />
        <Row style={[s.tag, { left: 28, top: 38 }]}><Icon name={page.top[0]} size={18} /><T v="smallBold">{page.top[1]}</T></Row>
        <Row style={[s.tag, { right: 28, bottom: 20 }]}><Icon name={page.low[0]} size={18} /><T v="smallBold">{page.low[1]}</T></Row>
      </Pressable>
      <Row style={{ gap: 8 }}>
        {PAGES.map((_, k) => <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${k + 1}-р хуудас`} hitSlop={12} onPress={() => setI(k)} style={{ height: 8, width: k === i ? 28 : 8, borderRadius: 4, backgroundColor: k === i ? color.brand : color.greenSoft }} />)}
      </Row>
      <View style={{ gap: 16 }}>
        <T v="display" accessibilityRole="header">{page.title}</T>
        <T c={color.muted}>{page.text}</T>
      </View>
      <View style={{ gap: 8 }}>
        <Button label="Эхлэх" icon="arrow-right" onPress={() => router.push('/register')} />
        <Button label="Надад бүртгэл бий" kind="plain" onPress={() => router.push('/login')} />
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  stage: { flex: 1, minHeight: 200, maxHeight: 420, borderRadius: 24, backgroundColor: color.mint, paddingHorizontal: 24, paddingTop: 72, paddingBottom: 48 },
  tag: { position: 'absolute', gap: 8, height: 44, paddingHorizontal: 16, borderRadius: 12, backgroundColor: color.card, ...(shadow as object) },
});
