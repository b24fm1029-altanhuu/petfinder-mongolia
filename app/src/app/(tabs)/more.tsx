import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import type { IconName } from '../../components/icons';
import { Screen } from '../../components/Screen';
import { Icon, IconBox, T } from '../../components/ui';
import { findVets } from '../../lib/geo';
import { color, themed, useTheme } from '../../theme';

type Item = [icon: IconName, title: string, text: string, to: string | (() => void)];
const GROUPS: [string, Item[]][] = [
  ['Миний', [
    ['flag', 'Миний зарууд', 'Оруулсан бүх зар', '/mine'],
    ['user', 'Миний мэдээлэл', 'Нэр, утас, дүүрэг', '/profile'],
    ['settings', 'Тохиргоо', 'Өнгө, сануулга, байршил', '/settings'],
  ]],
  ['Амьтад', [
    ['map', 'Газрын зураг', 'Алга болсон, олдсон амьтад', '/map'],
    ['heart', 'Гэртээ харьсан', 'Эзэнтэйгээ уулзсан амьтад', '/home-again'],
  ]],
  ['Тусламж', [
    ['sparkles', 'PET AI', 'Нохой, муурын тухай асуух', '/ai'],
    ['heart-pulse', 'Бие нь муу байна', 'Шинж тэмдгээр зөвлөгөө авах', '/symptom'],
    ['stethoscope', 'Ойрын малын эмнэлэг', 'Google Maps дээр нээнэ', findVets],
  ]],
];

export default function More() {
  useTheme();
  const router = useRouter();
  return (
    <Screen tab="more" root title="Бусад">
      {GROUPS.map(([group, items]) => (
        <View key={group} style={{ gap: 10 }}>
          <T v="h2">{group}</T>
          <View style={s.list}>
            {items.map(([icon, title, text, to], i) => (
              <Pressable key={title} accessibilityRole="button" accessibilityLabel={title} onPress={() => (typeof to === 'string' ? router.push(to) : to())}
                style={({ pressed }) => [s.item, i > 0 && { borderTopWidth: 1 }, pressed && { backgroundColor: color.mint }]}>
                <IconBox name={icon} />
                <View style={{ flex: 1 }}><T v="bold">{title}</T><T v="caption">{text}</T></View>
                <Icon name="chevron-right" tint={color.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </Screen>
  );
}

const s = themed(() => ({
  list: { borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.card, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 13, borderColor: color.line },
}));
