import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PetSelect } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Icon, Photo, Row, T, TextLink, toast } from '../components/ui';
import { answer, type Answer } from '../lib/brain';
import { ageOf, genitive } from '../lib/format';
import { pickPhoto } from '../lib/photo';
import { setState, usePet, useStore, type Message } from '../lib/store';
import { color, font } from '../theme';

const add = (m: Message) => setState((s) => ({ chat: [...s.chat, m].slice(-40) }));

export default function Chat() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  const router = useRouter();
  const { chat } = useStore();
  const pet = usePet();
  const { bottom } = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState('');
  const [typing, setTyping] = useState(false);
  const asked = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function send(question: string, image = '') {
    if (!question.trim() && !image) return;
    add({ from: 'me', text: question.trim(), photo: image || undefined });
    setText('');
    setPhoto('');
    setTyping(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { add({ from: 'ai', answer: answer(question, pet, !!image) }); setTyping(false); }, 700);
  }
  useEffect(() => {
    if (q && !asked.current) { asked.current = true; send(q); }
  }, [q]);
  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 120);
    return () => clearTimeout(t);
  }, [chat.length, typing]);

  const follow = (f: string) => (/эмнэлэг олох/i.test(f) ? router.push('/vets') : send(f));
  const attach = () => pickPhoto('library').then((p) => p && setPhoto(p), (e: Error) => toast(e.message));

  const composer = (
    <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: Math.max(bottom, 16), gap: 8 }}>
      <View style={s.composer}>
        {photo ? <Row><Photo src={photo} style={{ width: 56, height: 56, borderRadius: 10 }} /><TextLink label="Хасах" onPress={() => setPhoto('')} /></Row> : null}
        <TextInput ref={input} value={text} onChangeText={setText} onSubmitEditing={() => send(text, photo)} placeholder={pet ? `${genitive(pet.name)} талаар асуух` : 'Асуултаа бичнэ үү'} placeholderTextColor={color.muted}
          accessibilityLabel="Асуулт" returnKeyType="send" style={s.input} />
        <Row style={{ gap: 4 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Зураг хавсаргах" onPress={attach} style={s.tool}><Icon name="camera" tint={color.muted} /></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Дуугаар асуух" onPress={() => { input.current?.focus(); toast('Гарны микрофон дээр дарж ярихад бичвэр болно.'); }} style={s.tool}><Icon name="mic" tint={color.muted} /></Pressable>
          <View style={{ flex: 1 }} />
          <Pressable accessibilityRole="button" accessibilityLabel="Илгээх" onPress={() => send(text, photo)} style={[s.tool, { backgroundColor: color.brand }]}><Icon name="send" tint={color.inverse} /></Pressable>
        </Row>
      </View>
      <T v="caption" style={{ textAlign: 'center' }}>Загварчилсан хариу. Ноцтой шинжид эмчид хандаарай.</T>
    </View>
  );

  return (
    <Screen title="PET AI" sub="Таны амьтны ухаалаг туслах" footer={composer} scrollRef={scroll} action={{ icon: 'eraser', label: 'Яриаг цэвэрлэх', onPress: () => { setState({ chat: [] }); toast('Яриаг цэвэрлэлээ.'); } }}>
      <PetSelect text={pet ? `${ageOf(pet.born)} · ${pet.weight} кг${pet.allergy ? ` · Харшил: ${pet.allergy.toLowerCase()}` : ''}` : undefined} />
      {chat.length ? null : (
        <Bot>
          <T v="small" c={color.text}>Сайн байна уу. Хоол, шинж тэмдэг, вакцин, зан үйлийн талаар асуугаарай.</T>
          <Follow items={['Ямар хоол тохирох вэ?', 'Хоол идэхгүй байна', 'Вакцин хийлгэх хугацаа болсон уу?']} onPress={follow} />
        </Bot>
      )}
      {chat.map((m, i) => (m.from === 'me' ? (
        <View key={i} style={s.me}>
          {m.photo ? <Photo src={m.photo} style={{ width: 180, height: 140, borderRadius: 8 }} /> : null}
          {m.text ? <T v="small" c={color.inverse}>{m.text}</T> : null}
        </View>
      ) : (
        <Bot key={i}>
          <Reply a={m.answer} />
          {m.answer.go || m.answer.cl ? (
            <View style={s.wrap}>
              {m.answer.go ? <Small label={m.answer.go[1]} onPress={() => router.navigate(m.answer.go![0])} /> : null}
              {m.answer.cl ? <Small label="Ойролцоох эмнэлэг" onPress={() => router.push('/vets')} /> : null}
            </View>
          ) : null}
          {i === chat.length - 1 && m.answer.f ? <Follow items={m.answer.f.filter((f) => !(m.answer.cl && /эмнэлэг олох/i.test(f)))} onPress={follow} /> : null}
        </Bot>
      )))}
      {typing ? <Bot><Row style={s.typing}>{[color.green, color.greenSoft, color.greenSoft].map((c, i) => <View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />)}</Row></Bot> : null}
    </Screen>
  );
}

function Bot({ children }: { children: React.ReactNode }) {
  return (
    <Row style={{ alignItems: 'flex-start' }}>
      <View style={s.avatar}><Icon name="paw-print" size={18} tint={color.inverse} /></View>
      <View style={{ flex: 1, gap: 10, alignItems: 'flex-start' }}>{children}</View>
    </Row>
  );
}

function Reply({ a }: { a: Answer }) {
  const alert = a.lv === 'a' || a.lv === 'r';
  const [bg, fg] = a.lv === 'r' ? [color.redSoft, color.red] : a.lv === 'a' ? [color.orangeSoft, color.orangeText] : [color.card, color.text];
  return (
    <>
      <Row style={[s.bubble, { backgroundColor: bg }, !alert && { borderWidth: 1, borderColor: color.line }]}>
        {alert ? <Icon name="triangle-alert" size={18} tint={fg} /> : null}
        <View style={{ flex: 1, gap: 4 }}>
          {a.h ? <T v="smallBold" c={fg}>{a.h}</T> : null}
          <T v="small" c={fg}>{a.x}</T>
        </View>
      </Row>
      {a.li?.map((x) => <Row key={x} style={{ gap: 8, alignItems: 'flex-start' }}><Icon name="check" size={18} /><T v="small" c={color.text} style={{ flex: 1 }}>{x}</T></Row>)}
      {a.nt ? <T v="caption">{a.nt}</T> : null}
    </>
  );
}

const Small = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={s.small}><T v="smallBold">{label}</T></Pressable>
);
const Follow = ({ items, onPress }: { items: string[]; onPress: (f: string) => void }) => (
  <View style={s.wrap}>{items.map((f) => <Small key={f} label={f} onPress={() => onPress(f)} />)}</View>
);

const s = StyleSheet.create({
  me: { alignSelf: 'flex-end', maxWidth: '80%', backgroundColor: color.brand, borderRadius: 10, padding: 16, gap: 8 },
  avatar: { width: 32, height: 32, borderRadius: 8, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center' },
  bubble: { alignSelf: 'stretch', alignItems: 'flex-start', borderRadius: 10, padding: 14, gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  small: { minHeight: 40, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: color.line, backgroundColor: color.card, justifyContent: 'center' },
  typing: { gap: 6, padding: 16, borderRadius: 10, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  composer: { borderWidth: 1, borderColor: color.line, borderRadius: 14, backgroundColor: color.card, padding: 10, gap: 4 },
  input: { minHeight: 40, paddingHorizontal: 6, fontFamily: font.regular, fontSize: 15, color: color.text },
  tool: { width: 44, height: 44, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
