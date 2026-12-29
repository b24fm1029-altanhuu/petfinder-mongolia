import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import type { IconName } from '../../components/icons';
import { Screen } from '../../components/Screen';
import { Badge, Icon, IconBox, Row, T } from '../../components/ui';
import { color } from '../../theme';

type Item = [icon: IconName, title: string, text: string, to: string, sample?: boolean];
const GROUPS: [string, Item[]][] = [
  ['Тусламж', [
    ['heart-pulse', 'Бие нь муу байна', 'Шинж тэмдгээр зөвлөгөө авах', '/symptom'],
    ['stethoscope', 'Малын эмнэлэг', 'Ойр эмнэлэг, цаг', '/vets', true],
    ['message-circle', 'Асуулт асуух', 'PET AI туслах', '/chat', true],
    ['siren', 'Яаралтай тусламж', 'Гэмтсэн амьтанд туслах', '/urgent', true],
  ]],
  ['Үрчлэх, худалдаа', [
    ['heart', 'Амьтан үрчлэх', 'Шинэ гэр хайж буй амьтад', '/adopt', true],
    ['megaphone', 'Зарууд', 'Үрчлүүлэх, бараа, үйлчилгээ', '/market', true],
    ['store', 'Дэлгүүр', 'Хоол, хэрэгсэл', '/shop', true],
  ]],
  ['Миний', [
    ['flag', 'Миний зарууд', 'Оруулсан бүх зар', '/mine'],
    ['user', 'Миний мэдээлэл', 'Нэр, утас, дүүрэг', '/profile'],
    ['settings', 'Тохиргоо', 'Сануулга, байршил', '/settings'],
  ]],
];

export default function More() {
  const router = useRouter();
  return (
    <Screen tab="more" root title="Бусад">
      {GROUPS.map(([group, items]) => (
        <View key={group} style={{ gap: 10 }}>
          <T v="h2">{group}</T>
          <View style={s.list}>
            {items.map(([icon, title, text, to, sample], i) => (
              <Pressable key={to} accessibilityRole="button" accessibilityLabel={title} onPress={() => router.push(to)}
                style={({ pressed }) => [s.item, i > 0 && { borderTopWidth: 1 }, pressed && { backgroundColor: color.mint }]}>
                <IconBox name={icon} tone={icon === 'siren' ? 'red' : 'mint'} />
                <View style={{ flex: 1 }}>
                  <Row style={{ gap: 8 }}><T v="bold" style={{ flexShrink: 1 }}>{title}</T>{sample ? <Badge center label="Жишээ" tone="orange" /> : null}</Row>
                  <T v="caption">{text}</T>
                </View>
                <Icon name="chevron-right" tint={color.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}
      <T v="caption">«Жишээ» гэсэн хэсгийн мэдээлэл зохиомол. Жинхэнэ байгууллагууд холбогдоогүй.</T>
    </Screen>
  );
}

const s = StyleSheet.create({
  list: { borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.card, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 13, borderColor: color.line },
});
