import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, View, type ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PetSelect } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Appear, Bone, Button, Card, Chip, Empty, Icon, IconBox, Photo, Row, Sheet, T, TextLink, Toggle, toast } from '../components/ui';
import { ask, FAILED, retry, useAi, useAiReady } from '../lib/ai';
import { pickPhoto } from '../lib/photo';
import { setState, usePet, useStore, type Settings } from '../lib/store';
import { color, font, themed, useTheme } from '../theme';

const STARTERS = ['Гөлгийг хэдэн удаа хооллох вэ?', 'Гөлөгт ямар вакцин хэзээ хийлгэх вэ?', 'Нохойд ямар хоол хортой вэ?', 'Муур маань шинэ гэрт дасахгүй байна', 'Нохой алга боллоо. Юу хийх вэ?'];
const set = (patch: Partial<Settings>) => setState((s) => ({ settings: { ...s.settings, ...patch } }));

export default function PetAi() {
  useTheme();
  const router = useRouter();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { ai: turns, settings } = useStore();
  const pet = usePet();
  const { busy, text: answer, left } = useAi();
  const { bottom } = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [text, setText] = useState(q ?? '');
  const [photo, setPhoto] = useState('');
  const [sheet, setSheet] = useState(false);
  const missing = useAiReady() === false;
  const ready = !busy && !missing && (!!text.trim() || !!photo);

  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(t);
  }, [turns.length, busy, Math.floor(answer.length / 60)]);

  function send(question: string, image = '') {
    if (busy || (!question.trim() && !image)) return;
    setText('');
    setPhoto('');
    ask({ text: question.trim(), photo: image || undefined });
  }
  const attach = () => pickPhoto('library').then((p) => p && setPhoto(p), (e: Error) => toast(e.message, true));

  if (missing && !turns.length) {
    return (
      <Screen title="PET AI">
        <Empty icon="sparkles" title="PET AI удахгүй нээгдэнэ" text="Нохой, муурын тухай асуултад монголоор хариулна. Одоогоор холбогдоогүй байна. Тэр хүртэл эдгээр тусална.">
          <Button label="Малын эмнэлэгт залгах" icon="phone" onPress={() => router.push('/vets')} />
          <Button label="Вакцины хуваарь" icon="syringe" kind="soft" onPress={() => router.push('/vaccines')} />
          <Button label="Шинж тэмдгээр шалгах" icon="heart-pulse" kind="plain" onPress={() => router.push('/symptom')} />
        </Empty>
      </Screen>
    );
  }

  // Асуулт гадны үйлчилгээ рүү явдаг тул эхлээд хэлж, зөвшөөрөл авна.
  if (!settings.ai) {
    return (
      <Screen title="PET AI">
        <Card>
          <IconBox name="sparkles" size={56} />
          <T v="h2">Нохой, муурынхаа тухай асуугаарай</T>
          <T>Хоол, вакцин, зан байдал, амьтан алга болоход юу хийхийг монголоор хариулна.</T>
          <T v="small">Асуулт, зураг чинь хариу бэлдэхээр Anthropic компанийн Claude AI руу илгээгдэнэ. Яриа зөвхөн энэ утсанд хадгалагдана.</T>
          <T v="small">AI алдаж болно. Эмчийг орлохгүй.</T>
          {pet ? <Row><View style={{ flex: 1 }}><T>{pet.name}: бүртгэлийг нь ашиглах</T><T v="caption">Нас, жин, харшил, вакцин хамт илгээгдэнэ</T></View><Toggle label="Бүртгэл ашиглах" on={settings.aiPet} onChange={(aiPet) => set({ aiPet })} /></Row> : null}
        </Card>
        <Button label="Зөвшөөрөөд эхлэх" icon="check" onPress={() => set({ ai: true })} />
      </Screen>
    );
  }

  const composer = (
    <View style={[s.footer, { paddingBottom: Math.max(bottom, 12) }]}>
      {photo ? <Row><Photo src={photo} style={{ width: 56, height: 56, borderRadius: 10 }} /><TextLink label="Зургийг хасах" onPress={() => setPhoto('')} /></Row> : null}
      <Row style={{ gap: 8, alignItems: 'flex-end' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Зураг хавсаргах" onPress={attach} style={[s.round, { backgroundColor: color.mint }]}><Icon name="camera" /></Pressable>
        <TextInput value={text} onChangeText={setText} multiline maxLength={1000} placeholder="Асуултаа бичнэ үү" placeholderTextColor={color.hint} accessibilityLabel="Асуулт" style={s.input} />
        <Pressable accessibilityRole="button" accessibilityLabel="Илгээх" accessibilityState={{ disabled: !ready }} disabled={!ready} onPress={() => send(text, photo)} style={[s.round, { backgroundColor: color.brand }, !ready && { opacity: 0.4 }]}>
          <Icon name="send" tint={color.inverse} />
        </Pressable>
      </Row>
      <T v="caption" style={{ textAlign: 'center' }}>{left !== null && left <= 5 ? `Өнөөдөр ${left} асуулт үлдлээ.` : 'AI алдаж болно. Эмчийг орлохгүй.'}</T>
    </View>
  );

  return (
    <Screen title="PET AI" footer={composer} scrollRef={scroll} action={{ icon: 'settings', label: 'PET AI тохиргоо', onPress: () => setSheet(true) }}>
      {settings.aiPet && pet ? <PetSelect /> : null}
      {turns.length ? null : (
        <View style={{ gap: 12 }}>
          <T v="h2">Юу асуух вэ?</T>
          {STARTERS.map((q, i) => <Appear key={q} index={i}><Chip label={q} on={false} onPress={() => send(q)} /></Appear>)}
        </View>
      )}
      {turns.map((t, i) => (t.from === 'me' ? (
        <View key={i} style={{ gap: 8 }}>
          <View style={[s.bubble, s.mine]}>
            {t.photo ? <Photo src={t.photo} style={{ width: 200, height: 160, borderRadius: 10 }} label="Илгээсэн зураг" /> : null}
            {t.text ? <T c={color.inverse} selectable>{t.text}</T> : null}
          </View>
          {t.failed || (i === turns.length - 1 && !busy) ? (
            <View style={[s.bubble, s.error]}>
              <T c={color.red}>{t.failed ?? FAILED}</T>
              {i === turns.length - 1 && !busy ? <TextLink label="Дахин илгээх" onPress={retry} /> : null}
            </View>
          ) : null}
        </View>
      ) : <Answer key={i} text={t.text} />))}
      {busy ? (answer ? <Answer text={answer} live /> : (
        <View style={[s.bubble, s.theirs, { width: 200, gap: 10, paddingVertical: 16 }]} accessibilityLabel="PET AI хариулж байна"><Bone style={{ height: 14 }} /><Bone style={{ height: 14, width: '65%' }} /></View>
      )) : null}
      <Sheet open={sheet} onClose={() => setSheet(false)} title="PET AI">
        {pet ? <Row><View style={{ flex: 1 }}><T>{pet.name}: бүртгэлийг нь ашиглах</T><T v="caption">Нас, жин, харшил, вакцин хамт илгээгдэнэ</T></View><Toggle label="Бүртгэл ашиглах" on={settings.aiPet} onChange={(aiPet) => set({ aiPet })} /></Row> : null}
        <T v="small">Асуулт, зураг Anthropic компанийн Claude AI руу илгээгдэнэ. Яриа зөвхөн энэ утсанд хадгалагдана.</T>
        <Button label="Яриаг устгах" icon="trash-2" kind="soft" disabled={busy || !turns.length} onPress={() => { setState({ ai: [] }); setSheet(false); }} />
      </Sheet>
    </Screen>
  );
}

/** Хариуны сэдвээс хамаарч апп-ын хэрэгтэй хэсэг рүү холбоно. */
const LINKS: [RegExp, string, Href][] = [
  [/эмнэлэг|эмч/i, 'Малын эмнэлэгт залгах', '/vets'],
  [/вакцин/i, 'Вакцины хуваарь', '/vaccines'],
  [/зар оруул|алга болсон/i, 'Зар оруулах', '/report?kind=lost'],
];

function Answer({ text, live }: { text: string; live?: boolean }) {
  const router = useRouter();
  return (
    <View style={[s.bubble, s.theirs]}>
      <T selectable>{text.replace(/\*\*|^#+ /gm, '')}</T>
      {live ? null : LINKS.filter(([match]) => match.test(text)).map(([, label, to]) => <TextLink key={label} label={label} arrow onPress={() => router.push(to)} />)}
    </View>
  );
}

const s = themed(() => ({
  bubble: { maxWidth: '88%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, gap: 8 },
  mine: { alignSelf: 'flex-end', backgroundColor: color.brand, borderBottomRightRadius: 4 },
  theirs: { alignSelf: 'flex-start', backgroundColor: color.card, borderWidth: 1, borderColor: color.line, borderBottomLeftRadius: 4 },
  error: { alignSelf: 'flex-end', backgroundColor: color.redSoft },
  footer: { paddingHorizontal: 16, paddingTop: 10, gap: 8, borderTopWidth: 1, borderColor: color.line, backgroundColor: color.card },
  input: { flex: 1, minHeight: 48, maxHeight: 130, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, borderRadius: 24, borderWidth: 1, borderColor: color.line, backgroundColor: color.page, fontFamily: font.regular, fontSize: 17, color: color.text },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
}));
