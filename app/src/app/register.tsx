import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Auth, EmailField, goodEmail, GreenButton, PasswordField, Pill } from '../components/Auth';
import { Note } from '../components/ui';
import { WHY, type Why } from '../lib/guest';
import { register } from '../lib/session';
import { useTheme } from '../theme';

export default function Register() {
  useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ why?: Why; next?: string }>();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const clear = (key: string) => setErrors((e) => ({ ...e, [key]: '', all: '' }));
  async function submit() {
    const bad: Record<string, string> = {};
    if (!name.trim()) bad.name = 'Нэрээ бичнэ үү.';
    if (!goodEmail(email)) bad.email = 'И-мэйл хаягаа шалгана уу.';
    if (password.length < 8) bad.password = 'Дор хаяж 8 тэмдэгт бичнэ үү.';
    setErrors(bad);
    if (Object.keys(bad).length) return;
    setBusy(true);
    try {
      const at = email.trim().toLowerCase();
      // Сервер код шаарддаг бол код оруулах дэлгэц рүү, үгүй бол шууд нэвтэрнэ.
      if (await register({ name: name.trim(), email: at, password, district: '' })) router.replace({ pathname: '/verify', params: { ...params, email: at, mode: 'signup' } });
    } catch (e) {
      setErrors({ all: (e as Error).message });
      setBusy(false);
    }
  }
  return (
    <Auth still title="Бүртгүүлэх" text={(params.why && WHY[params.why]) || undefined} swap={{ question: 'Бүртгэлтэй юу?', label: 'Нэвтрэх', onPress: () => router.replace({ pathname: '/login', params }) }}>
      <Pill icon="user" label="Таны нэр" error={errors.name} maxLength={40} value={name} onChangeText={(t) => { setName(t); clear('name'); }} autoComplete="name" autoCapitalize="words" />
      <EmailField value={email} error={errors.email} onChange={(t) => { setEmail(t); clear('email'); }} />
      <PasswordField fresh value={password} error={errors.password} onChange={(t) => { setPassword(t); clear('password'); }} onSubmit={submit} />
      {errors.all ? <Note icon="circle-alert" tone="red">{errors.all}</Note> : null}
      <GreenButton label="Бүртгүүлэх" busy={busy} onPress={submit} />
    </Auth>
  );
}
