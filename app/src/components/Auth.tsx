import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Children, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop, SvgXml } from 'react-native-svg';
import { setGuest } from '../lib/guest';
import { color, font, themed } from '../theme';
import { RIDER } from './art';
import type { IconName } from './icons';
import { buzz, Icon, Row, T, Tap, TextLink } from './ui';

const native = Platform.OS !== 'web';
const LIME = '#8CC36A';

/** Утасны «хөдөлгөөн багасгах» тохиргоо. null: хараахан мэдэгдээгүй. */
export function useCalm() {
  const [calm, setCalm] = useState<boolean | null>(null);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setCalm, () => setCalm(false)); }, []);
  return calm;
}

/** Ногоон уусалт дэвсгэр. Вэб дээр ард үлдсэн дэлгэцтэй id давхардвал уусалт алга болдог тул useId. */
function Green({ flat }: { flat?: boolean }) {
  const id = `green${useId().replace(/\W/g, '')}`;
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2={flat ? '0' : '1'}><Stop offset="0" stopColor="#153D32" /><Stop offset="0.5" stopColor="#2C6B4C" /><Stop offset="1" stopColor="#62A04A" /></LinearGradient></Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

const NAME = [...'PetFinder.'];
const tintOf = (i: number, dark: string) => (i > 2 && i < 9 ? LIME : dark);

/* ---------- Нээлтийн хөдөлгөөн ---------- */

/** Мопедтой нохой зүүнээс орж ирээд, нэр гарч, баруун тийш явж одно. Дарахад шууд алгасна. */
export function Splash({ onDone }: { onDone: () => void }) {
  const { width } = useWindowDimensions();
  const calm = useCalm();
  const [ride, word, line] = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];
  const leave = useRef(NAME.map(() => new Animated.Value(0))).current;
  const done = useRef(false);
  const finish = () => { if (!done.current) { done.current = true; onDone(); } };
  useEffect(() => {
    if (calm === null) return;
    if (calm) return finish();
    const go = (v: Animated.Value, toValue: number, duration: number, easing = Easing.out(Easing.cubic)) => Animated.timing(v, { toValue, duration, easing, useNativeDriver: native });
    const run = Animated.sequence([
      Animated.delay(200), go(ride, 1, 750), go(word, 1, 350), go(line, 1, 300), Animated.delay(950),
      Animated.parallel([go(line, 0, 160), go(ride, 2, 520, Easing.in(Easing.cubic)), Animated.stagger(28, leave.map((v) => go(v, 1, 300, Easing.in(Easing.quad))))]),
      Animated.delay(120),
    ]);
    run.start(({ finished }) => { if (finished) finish(); });
    return () => run.stop();
  }, [calm]);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Алгасах" onPress={finish} style={s.splash}>
      <StatusBar style="auto" />
      <Animated.View style={{ transform: [{ translateX: ride.interpolate({ inputRange: [0, 1, 2], outputRange: [-(width + 240) / 2, 0, (width + 240) / 2] }) }, { rotate: ride.interpolate({ inputRange: [0, 0.8, 1, 1.4, 2], outputRange: ['-5deg', '3deg', '0deg', '-4deg', '-4deg'] }) }] }}>
        <SvgXml xml={RIDER} width={210} height={180} />
      </Animated.View>
      <Animated.View accessible accessibilityLabel="PetFinder" style={{ flexDirection: 'row', opacity: word, transform: [{ translateY: word.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
        {NAME.map((c, i) => {
          const v = leave[i]!;
          return <Animated.Text key={i} style={{ fontFamily: font.heading, fontSize: 38, lineHeight: 50, color: tintOf(i, color.accent), opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 46] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, i % 2 ? 16 : -10] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '16deg'] }) }] }}>{c}</Animated.Text>;
        })}
      </Animated.View>
      <Animated.View style={{ opacity: line }}><T v="small">Амьтнаа гэрт нь хамт хүргэе</T></Animated.View>
    </Pressable>
  );
}

/* ---------- Нэвтрэх, бүртгүүлэх хоёрын хүрээ ---------- */

/** Дээрээс бууж ирэх ногоон хэсэг, баруунаас орж ирэх нохой, дараа нь мөр мөрөөрөө тодрох маягт. */
export function Auth({ title, text, children, swap, still }: { title: string; text?: string; children: ReactNode; still?: boolean; swap: { question: string; label: string; onPress: () => void } }) {
  const { top, bottom } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const router = useRouter();
  const calm = useCalm();
  const [drop, art] = [useRef(new Animated.Value(still ? 1 : 0)).current, useRef(new Animated.Value(still ? 1 : 0)).current];
  const items = Children.toArray(children);
  const rows = useRef(Array.from({ length: 12 }, () => new Animated.Value(0))).current;
  useEffect(() => {
    if (calm === null) return;
    const all = [drop, art, ...rows];
    if (calm) return all.forEach((v) => v.setValue(1));
    const go = (v: Animated.Value, duration: number) => Animated.timing(v, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: native });
    const run = Animated.parallel([
      go(drop, 480), Animated.sequence([Animated.delay(still ? 0 : 430), go(art, 560)]),
      Animated.sequence([Animated.delay(still ? 0 : 330), Animated.stagger(55, rows.map((v) => go(v, 300)))]),
    ]);
    run.start();
    return () => run.stop();
  }, [calm]);
  const head = Math.max(188, Math.min(270, height * 0.29)) + top;
  const rider = Math.min(196, width * 0.5);
  const show = (i: number) => { const v = rows[Math.min(i, rows.length - 1)]!; return { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }; };
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.card }} behavior={native && Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false} contentContainerStyle={{ flexGrow: 1 }}>
        <Animated.View style={[s.head, { height: head, transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-head, 0] }) }] }]}>
          <Green />
          <Animated.View pointerEvents="none" style={{ position: 'absolute', right: 4, bottom: 10, transform: [{ translateX: art.interpolate({ inputRange: [0, 1], outputRange: [rider + 20, 0] }) }, { scaleX: -1 }] }}>
            <SvgXml xml={RIDER} width={rider} height={(rider * 240) / 280} />
          </Animated.View>
          <View style={{ paddingTop: top + 18, paddingHorizontal: 24, gap: 6, width: width - rider + 36, maxWidth: '64%' }}>
            {router.canGoBack() ? <Pressable accessibilityRole="button" accessibilityLabel="Буцах" hitSlop={8} onPress={() => router.back()} style={s.back}><Icon name="chevron-left" tint="#FFFFFF" /></Pressable> : null}
            <T style={{ fontFamily: font.heading, fontSize: 27, lineHeight: 36 }} c="#FFFFFF" numberOfLines={1} accessibilityLabel="PetFinder">Pet<T style={{ fontFamily: font.heading, fontSize: 27, lineHeight: 36 }} c="#B5E08F">Finder</T>.</T>
            <T v="small" c="#DCEBD5">Амьтнаа гэрт нь{'\n'}хамт хүргэе.</T>
          </View>
        </Animated.View>
        <View style={[s.form, { paddingBottom: bottom + 20 }]}>
          <Animated.View style={[{ gap: 2 }, show(0)]}>
            <T v="h1" accessibilityRole="header">{title}</T>
            {text ? <T v="small">{text}</T> : null}
          </Animated.View>
          {items.map((c, i) => <Animated.View key={(c as { key?: string }).key ?? i} style={show(i + 1)}>{c}</Animated.View>)}
          <Animated.View style={[{ gap: 14 }, show(items.length + 1)]}>
            <Row style={{ gap: 14 }}><View style={s.rule} /><T v="caption">Эсвэл</T><View style={s.rule} /></Row>
            <Row style={{ gap: 12 }}>
              <Side icon="paw-print" label="Бүртгэлгүй үзэх" onPress={() => { setGuest(true); if (router.canDismiss()) router.dismissAll(); router.replace('/'); }} />
              <Side red icon="siren" label="Яаралтай" onPress={() => router.push('/emergency')} />
            </Row>
            <Row style={{ justifyContent: 'center', gap: 6 }}><T v="small">{swap.question}</T><TextLink label={swap.label} onPress={swap.onPress} /></Row>
          </Animated.View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Side({ icon, label, red, onPress }: { icon: IconName; label: string; red?: boolean; onPress: () => void }) {
  const tint = red ? color.red : color.accent;
  return <Tap accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.side, red ? null : { flex: 1.5 }]} pressedStyle={{ opacity: 0.7 }}><Icon name={icon} size={20} tint={tint} /><T v="smallBold" c={tint} numberOfLines={1}>{label}</T></Tap>;
}

/** Уусалттай ногоон товч. */
export function GreenButton({ label, busy, onPress }: { label: string; busy?: boolean; onPress: () => void }) {
  return (
    <Tap accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ busy: !!busy, disabled: !!busy }} disabled={busy} onPress={() => { buzz(); onPress(); }} style={s.green} pressedStyle={{ opacity: 0.85 }}>
      <Green flat />
      {busy ? <ActivityIndicator color="#FFFFFF" /> : <T v="bold" c="#FFFFFF">{label}</T>}
    </Tap>
  );
}

/** Дугуй ирмэгтэй талбар. Алдаа нь доороо улаанаар гарна. */
export function Pill({ icon, label, error, right, ...rest }: TextInputProps & { icon: IconName; label: string; error?: string; right?: ReactNode }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <View style={[s.pill, focus && { borderColor: color.accent }, !!error && { borderColor: color.red }]}>
        <Icon name={icon} tint={error ? color.red : color.muted} />
        <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={color.hint} autoCapitalize="none" autoCorrect={false} {...rest}
          onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }} onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }} style={s.pillText} />
        {right}
      </View>
      {error ? <T v="caption" c={color.red} style={{ paddingHorizontal: 20 }}>{error}</T> : null}
    </View>
  );
}

type FieldProps = { value: string; onChange: (t: string) => void; error?: string };
export const goodEmail = (t: string) => /^\S+@\S+\.\S{2,}$/.test(t.trim());

export function EmailField({ value, onChange, error }: FieldProps) {
  const [odd, setOdd] = useState(false);
  // Бичиж дуусмагц л шалгана: үсэг бүр дээр улайхгүй.
  useEffect(() => {
    if (!value.trim() || goodEmail(value)) return setOdd(false);
    const t = setTimeout(() => setOdd(true), 900);
    return () => clearTimeout(t);
  }, [value]);
  return <Pill icon="mail" label="И-мэйл" value={value} onChangeText={onChange} error={error || (odd ? 'И-мэйл хаяг дутуу байна.' : '')} keyboardType="email-address" autoComplete="email" maxLength={200} />;
}

export function PasswordField({ value, onChange, error, fresh, onSubmit }: FieldProps & { fresh?: boolean; onSubmit?: () => void }) {
  const [show, setShow] = useState(false);
  return (
    <Pill icon="lock" label={fresh ? 'Нууц үг, 8+ тэмдэгт' : 'Нууц үг'} value={value} onChangeText={onChange} error={error} secureTextEntry={!show} autoComplete={fresh ? 'new-password' : 'current-password'} onSubmitEditing={onSubmit}
      right={<Pressable accessibilityRole="button" accessibilityLabel={show ? 'Нууц үгийг нуух' : 'Нууц үгийг харах'} hitSlop={12} onPress={() => setShow(!show)}><Icon name={show ? 'eye' : 'eye-off'} tint={color.muted} /></Pressable>} />
  );
}

const s = themed(() => ({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingBottom: 60, backgroundColor: color.page, overflow: 'hidden' },
  head: { borderBottomLeftRadius: 34, borderBottomRightRadius: 34, overflow: 'hidden', backgroundColor: '#2C6B4C' },
  back: { width: 38, height: 38, marginLeft: -6, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)' },
  form: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 22, gap: 14 },
  rule: { flex: 1, height: 1, backgroundColor: color.line },
  side: { flex: 1, height: 50, borderRadius: 25, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, backgroundColor: color.mint },
  green: { height: 54, borderRadius: 27, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#2C6B4C' },
  pill: { height: 54, borderRadius: 27, borderWidth: 1.5, borderColor: color.mint, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, backgroundColor: color.mint },
  pillText: { flex: 1, minWidth: 0, height: '100%', fontFamily: font.regular, fontSize: 17, color: color.text, ...(native ? null : { outlineStyle: 'none' as never }) },
}));
