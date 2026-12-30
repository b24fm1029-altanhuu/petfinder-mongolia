import { type Href, useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import type { IconName } from '../../components/icons';
import { Screen } from '../../components/Screen';
import { Icon, IconBox, ItemRow, T } from '../../components/ui';
import { useAppVets } from '../../lib/cases';
import { SITTING } from '../../lib/config';
import { openToGuests, useGate } from '../../lib/guest';
import { color, themed, useTheme } from '../../theme';

type Item = [icon: IconName, title: string, text: string, to: string];
const GROUPS: [string, Item[]][] = [
  ['Миний', [
    ['flag', 'Миний зарууд', 'Оруулсан бүх зар', '/mine'],
    ['user', 'Миний мэдээлэл', 'Нэр, утас, дүүрэг', '/profile'],
    ['settings', 'Тохиргоо', 'Өнгө, сануулга, байршил', '/settings'],
  ]],
  ['Амьтад', [
    ['map', 'Газрын зураг', 'Алга болсон, олдсон амьтад', '/map'],
    ['house', 'Амьтан харуулах', 'Түр харах хүн олох, өөрөө харах', '/sits'],
    ['heart', 'Гэртээ харьсан', 'Эзэнтэйгээ уулзсан амьтад', '/home-again'],
  ]],
  ['Тусламж', [
    ['siren', 'Яаралтай тусламж', 'Малын эмч рүү шууд залгах', '/emergency'],
    ['sparkles', 'PET AI', 'Нохой, муурын тухай асуух', '/ai'],
    ['heart-pulse', 'Бие нь муу байна', 'Шинж тэмдгээр зөвлөгөө авах', '/symptom'],
    ['send', 'Эмчид шинж тэмдэг илгээх', 'Бичвэр, зургийг нэгтгэнэ', '/ask-vet'],
    ['stethoscope', 'Малын эмнэлэг', 'Утас, хаяг, гэрт очдог эмч', '/vets'],
    ['syringe', 'Вакцины хуваарь', 'Ямар вакцин хэзээ хийлгэх', '/vaccines'],
  ]],
];

export default function More() {
  useTheme();
  const router = useRouter();
  const { go, signedIn } = useGate();
  const { vets, iAmVet } = useAppVets();
  return (
    <Screen tab="more" root title="Бусад">
      {signedIn ? null : <ItemRow icon="user" title="Нэвтрэх эсвэл бүртгүүлэх" text="Зар нийтлэх, бичих, амьтнаа хадгалах" onPress={() => router.push('/register')} />}
      {vets.length || iAmVet ? <ItemRow icon="stethoscope" title="Эмчийн зөвлөгөө" text={iAmVet ? 'Танд ирсэн асуултууд' : 'Илгээсэн асуулт, хариу'} onPress={() => router.push('/cases')} /> : null}
      {GROUPS.filter(([group]) => signedIn || group !== 'Миний').map(([group, items]) => (
        <View key={group} style={{ gap: 10 }}>
          <T v="h2">{group}</T>
          <View style={s.list}>
            {items.filter(([, , , to]) => SITTING || to !== '/sits').map(([icon, title, text, to], i) => (
              <Pressable key={title} accessibilityRole="button" accessibilityLabel={title} onPress={() => (openToGuests([to.slice(1)]) ? router.push(to as Href) : go(to, to === '/ai' ? 'ai' : to === '/sits' ? 'sit' : 'pets'))}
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
