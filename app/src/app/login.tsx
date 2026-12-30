import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Auth, EmailField, goodEmail, GreenButton, PasswordField } from '../components/Auth';
import { Tick } from '../components/sitting';
import { Note, Row, TextLink, toast } from '../components/ui';
import { login, sendCode, setKeep, useMailReady } from '../lib/session';
import { useTheme } from '../theme';

export default function Login({ drop }: { drop?: boolean }) {
  useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ why?: string; next?: string }>();
  const mail = useMailReady();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [keep, setKept] = useState(true);
  const [busy, setBusy] = useState(false);
  const at = email.trim().toLowerCase();
  const toCode = (mode: 'signup' | 'reset') => router.push({ pathname: '/verify', params: { ...params, email: at, mode } });

  async function submit() {
    const bad = { email: goodEmail(email) ? '' : 'И-мэйл хаягаа бичнэ үү.', password: password ? '' : 'Нууц үгээ бичнэ үү.' };
    setErrors(bad);
    if (bad.email || bad.password) return;
    setBusy(true);
    try {
      await setKeep(keep);
      await login(at, password);
    } catch (e) {
      setBusy(false);
      if ((e as { code?: string }).code !== 'email_not_confirmed') return setErrors({ all: (e as Error).message });
      // Бүртгүүлээд кодоо оруулаагүй хүн: шинэ код явуулна.
      sendCode(at, 'signup').catch(() => {});
      toCode('signup');
    }
  }
  async function forgot() {
    if (!goodEmail(email)) return setErrors({ email: 'Эхлээд и-мэйлээ бичнэ үү.' });
    setBusy(true);
    try { await sendCode(at, 'reset'); toCode('reset'); } catch (e) { toast((e as Error).message, true); }
    setBusy(false);
  }
  return (
    <Auth title="Тавтай морил" still={!drop} swap={{ question: 'Бүртгэлгүй юу?', label: 'Бүртгүүлэх', onPress: () => (drop ? router.push('/register') : router.replace({ pathname: '/register', params })) }}>
      <EmailField value={email} error={errors.email} onChange={(t) => { setEmail(t); setErrors({}); }} />
      <PasswordField value={password} error={errors.password} onChange={(t) => { setPassword(t); setErrors({}); }} onSubmit={submit} />
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flexShrink: 1 }}><Tick small label="Нэвтэрсэн хэвээр" on={keep} onPress={() => setKept(!keep)} /></View>
        {mail ? <TextLink label="Нууц үг мартсан?" onPress={forgot} /> : null}
      </Row>
      {errors.all ? <Note icon="circle-alert" tone="red">{errors.all}</Note> : null}
      <GreenButton label="Нэвтрэх" busy={busy} onPress={submit} />
    </Auth>
  );
}
