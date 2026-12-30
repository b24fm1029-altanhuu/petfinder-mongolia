import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GreenButton, PasswordField, useCalm } from '../components/Auth';
import { PawPrint, type Phase } from '../components/PawPrint';
import { Icon, Row, T, Tap, toast } from '../components/ui';
import { checkCode, newPassword, sendCode } from '../lib/session';
import { color, font, themed, useTheme } from '../theme';

const LENGTH = 6;
const TRIES = 5;
/** Supabase нэг хаяг руу минутад нэгээс олон код явуулдаггүй. */
const WAIT = 60;
const masked = (email: string) => email.replace(/^(.{1,2})[^@]*/, '$1••••');

/** И-мэйлээр ирсэн 6 оронтой код. mode=reset бол дараа нь шинэ нууц үг асууна. */
export default function Verify() {
  useTheme();
  const { email = '', mode } = useLocalSearchParams<{ email?: string; mode?: 'signup' | 'reset' }>();
  const reset = mode === 'reset';
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const window = useWindowDimensions();
  const calm = useCalm();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [code, setCode] = useState('');
  const [phase, setPhase] = useState<Phase>('typing');
  const [checking, setChecking] = useState(false);
  const [settled, setSettled] = useState(false);
  const [wrong, setWrong] = useState('');
  const [tries, setTries] = useState(TRIES);
  const [focus, setFocus] = useState(false);
  const [until, setUntil] = useState(() => Date.now() + WAIT * 1000);
  const [left, setLeft] = useState(WAIT);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const enter = useRef<(() => Promise<void>) | null>(null);
  const pasting = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => { if (!email) router.replace('/login'); return () => clearInterval(pasting.current); }, []);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [until]);

  const locked = checking || phase !== 'typing' || tries < 1;
  function change(text: string) {
    if (locked) return;
    const next = text.replace(/\D/g, '').slice(0, LENGTH);
    setCode(next);
    if (next.length === LENGTH) check(next);
  }
  async function check(full: string) {
    setChecking(true);
    // Сүүлийн орны зураас байрандаа очтол хариуг бүү харуул.
    const drawn = new Promise((r) => setTimeout(r, calm ? 0 : 1000));
    try {
      const go = await checkCode(email, full, reset ? 'reset' : 'signup');
      await drawn;
      enter.current = go;
      input.current?.blur();
      setPhase('ok');
    } catch (e) {
      await drawn;
      if ((e as { code?: string }).code === 'otp_expired') {
        setWrong(full);
        setTries((n) => n - 1);
        setPhase('bad');
      } else { // интернэт тасарсан зэрэг: оролдлогоос хасахгүй
        toast((e as Error).message, true);
        setCode('');
      }
    }
    setChecking(false);
  }
  const done = useCallback((p: 'ok' | 'bad') => {
    if (p === 'ok') return setSettled(true);
    setPhase('typing');
    setCode('');
    input.current?.focus();
  }, []);

  /** Хуулсан кодыг нэг нэгээр нь бичиж, хээг дарааллаар нь зурна. */
  async function paste() {
    if (locked) return;
    const text = await Clipboard.getStringAsync().catch(() => '');
    const full = /\d{6}/.exec(text.replace(/(\d)[ -](?=\d)/g, '$1'))?.[0];
    if (!full) return toast('Хуулсан код олдсонгүй.', true);
    let n = 0;
    clearInterval(pasting.current);
    setCode('');
    pasting.current = setInterval(() => {
      n += 1;
      if (n === LENGTH) clearInterval(pasting.current);
      change(full.slice(0, n));
    }, calm ? 1 : 110);
  }
  async function again() {
    try {
      await sendCode(email, reset ? 'reset' : 'signup');
      setTries(TRIES);
      setWrong('');
      setCode('');
      setUntil(Date.now() + WAIT * 1000);
      toast('Шинэ код явууллаа.');
    } catch (e) { toast((e as Error).message, true); }
  }
  async function finish() {
    if (reset && password.length < 8) return setError('Дор хаяж 8 тэмдэгт бичнэ үү.');
    setBusy(true);
    try {
      if (reset) await newPassword(password);
      await enter.current?.();
    } catch (e) {
      setError((e as Error).message);
      if (!reset) toast((e as Error).message, true);
      setBusy(false);
    }
  }

  const card = Math.min(window.width - 24, 420);
  const inner = card - 40;
  const size = Math.round(Math.min(inner * 0.76, Math.max(170, window.height * 0.4)));
  const cell = (inner - 5 * 8) / LENGTH;
  const origins = Array.from({ length: LENGTH }, (_, i) => cell / 2 + i * (cell + 8));
  const bad = phase === 'bad';
  const ok = phase === 'ok';
  const title = ok ? 'Баталгаажлаа' : bad ? 'Код таарсангүй' : 'Кодоо оруулна уу';
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.greenSoft }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="always" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingTop: top + 12, paddingBottom: bottom + 12 }}>
        <View style={[s.card, { width: card }]}>
          {ok ? null : <Pressable accessibilityRole="button" accessibilityLabel="Буцах" hitSlop={8} onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))} style={s.back}><Icon name="chevron-left" /></Pressable>}
          <View style={{ alignItems: 'center', gap: 4, paddingHorizontal: 34 }} accessibilityLiveRegion="polite">
            <T v="h1" c={bad ? color.red : color.text} accessibilityRole="header" style={{ textAlign: 'center' }}>{title}</T>
            {ok ? <T v="small">{reset ? 'Одоо шинэ нууц үгээ бичнэ үү' : 'И-мэйл хаяг тань зөв байна'}</T>
              : bad ? <T v="small" c={color.red} style={{ textAlign: 'center' }}><T v="small" style={{ textDecorationLine: 'line-through' }}>{wrong.slice(0, 3)} {wrong.slice(3)}</T>  {tries ? `${tries} оролдлого үлдлээ` : 'Шинэ код аваарай'}</T>
                : tries < 1 ? <T v="small" c={color.red} style={{ textAlign: 'center' }}>Оролдлого дууслаа. Шинэ код аваарай.</T>
                  : <T v="small" style={{ textAlign: 'center' }}>Илгээсэн: <T v="smallBold">{masked(email)}</T></T>}
          </View>
          <View style={{ zIndex: 1 }}><PawPrint size={size} width={inner} below={26} origins={origins} count={code.length} phase={phase} calm={!!calm} onDone={done} /></View>
          {settled ? (
            <View style={{ gap: 12 }}>
              {reset ? <PasswordField fresh value={password} error={error} onChange={(t) => { setPassword(t); setError(''); }} onSubmit={finish} /> : null}
              <GreenButton label="Үргэлжлүүлэх" busy={busy} onPress={finish} />
            </View>
          ) : (
            <>
              <View>
                <Row style={{ gap: 8 }} >
                  {origins.map((_, i) => {
                    const on = focus && !locked && i === Math.min(code.length, LENGTH - 1);
                    return (
                      <View key={i} style={[s.cell, { width: cell }, on && s.cellOn, bad && s.cellBad]}>
                        {code[i] ? <T style={{ fontFamily: font.heading, fontSize: 25, lineHeight: 32 }} c={bad ? color.red : color.text}>{code[i]}</T> : on ? <View style={s.caret} /> : null}
                      </View>
                    );
                  })}
                </Row>
                <TextInput ref={input} autoFocus value={code} onChangeText={change} editable={!locked} caretHidden accessibilityLabel="6 оронтой код" keyboardType="number-pad" inputMode="numeric" textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={LENGTH}
                  onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={s.input} />
              </View>
              <Row style={{ justifyContent: 'center', gap: 10, minHeight: 32 }}>
                {checking ? <ActivityIndicator color={color.accent} /> : (
                  <>
                    <Tap accessibilityRole="button" accessibilityLabel="Код буулгах" onPress={paste} style={s.link} pressedStyle={{ opacity: 0.6 }}><Icon name="clipboard" size={18} tint="#D9661B" /><T v="smallBold">Код буулгах</T></Tap>
                    <View style={s.dot} />
                    {left ? <T v="small">Дахин авах {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</T> : <Tap accessibilityRole="button" accessibilityLabel="Дахин авах" onPress={again} style={s.link} pressedStyle={{ opacity: 0.6 }}><T v="smallBold" c={color.accent}>Дахин авах</T></Tap>}
                  </>
                )}
              </Row>
            </>
          )}
        </View>
        <T v="caption" style={{ marginTop: 14, textAlign: 'center', opacity: ok ? 0 : 1 }}>Код ирээгүй бол спам хавтсаа шалгаарай.</T>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = themed(() => ({
  card: { padding: 20, paddingTop: 26, gap: 20, borderRadius: 32, backgroundColor: color.card, boxShadow: '0px 14px 40px rgba(8,28,22,0.14)' },
  back: { position: 'absolute', left: 14, top: 22, width: 44, height: 44, borderRadius: 22, zIndex: 2, alignItems: 'center', justifyContent: 'center' },
  cell: { height: 58, borderRadius: 14, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.mint, alignItems: 'center', justifyContent: 'center' },
  cellOn: { borderColor: '#F2681B', backgroundColor: color.card, boxShadow: '0px 0px 0px 4px rgba(242,104,27,0.16)' },
  cellBad: { borderColor: color.red, backgroundColor: color.redSoft },
  caret: { width: 2, height: 24, borderRadius: 1, backgroundColor: '#F2681B' },
  input: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0.02, fontSize: 17, color: 'transparent' },
  link: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 4 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: color.off },
}));
