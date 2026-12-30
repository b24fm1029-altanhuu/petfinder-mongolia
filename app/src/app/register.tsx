import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Auth, EmailField, PasswordField } from '../components/Auth';
import { Button, Field, Input, Note } from '../components/ui';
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
    if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) bad.email = 'И-мэйл хаягаа шалгана уу.';
    if (password.length < 8) bad.password = 'Дор хаяж 8 тэмдэгт бичнэ үү.';
    setErrors(bad);
    if (Object.keys(bad).length) return;
    setBusy(true);
    try {
      await register({ name: name.trim(), email: email.trim().toLowerCase(), password, district: '' });
    } catch (e) {
      setErrors({ all: (e as Error).message });
      setBusy(false);
    }
  }
  return (
    <Auth title="Бүртгүүлэх" text={(params.why && WHY[params.why]) || 'Нэг минут болно.'} swap={{ question: 'Бүртгэлтэй юу?', label: 'Нэвтрэх', onPress: () => router.replace({ pathname: '/login', params }) }}>
      <Field label="Таны нэр" error={errors.name}><Input icon="user" bad={!!errors.name} maxLength={40} value={name} onChangeText={(t) => { setName(t); clear('name'); }} placeholder="Номин" autoComplete="name" /></Field>
      <EmailField value={email} error={errors.email} hint="Зөвхөн нэвтрэхэд хэрэглэнэ. Бусдад харагдахгүй." onChange={(t) => { setEmail(t); clear('email'); }} />
      <PasswordField fresh value={password} error={errors.password} onChange={(t) => { setPassword(t); clear('password'); }} />
      {errors.all ? <Note icon="circle-alert" tone="red">{errors.all}</Note> : null}
      <Button label="Бүртгүүлэх" busy={busy} onPress={submit} />
    </Auth>
  );
}
