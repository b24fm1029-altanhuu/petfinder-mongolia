import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Auth, EmailField, PasswordField } from '../components/Auth';
import { Button, Field, Input, Note, Select } from '../components/ui';
import { DISTRICTS } from '../lib/geo';
import { register } from '../lib/session';
import { useTheme } from '../theme';

export default function Register() {
  useTheme();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [district, setDistrict] = useState(DISTRICTS[0]!.name);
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
      await register({ name: name.trim(), email: email.trim().toLowerCase(), password, district });
    } catch (e) {
      setErrors({ all: (e as Error).message });
      setBusy(false);
    }
  }
  return (
    <Auth title="Бүртгүүлэх" text="Бүртгүүлбэл зар оруулж, бусадтай бичилцэнэ." swap={{ question: 'Бүртгэлтэй юу?', label: 'Нэвтрэх', onPress: () => router.replace('/login') }}>
      <Field label="Таны нэр" hint="Чатад энэ нэр харагдана." error={errors.name}><Input icon="user" bad={!!errors.name} maxLength={40} value={name} onChangeText={(t) => { setName(t); clear('name'); }} placeholder="Номин" autoComplete="name" /></Field>
      <EmailField value={email} error={errors.email} hint="Бусдад харагдахгүй." onChange={(t) => { setEmail(t); clear('email'); }} />
      <PasswordField fresh value={password} error={errors.password} onChange={(t) => { setPassword(t); clear('password'); }} />
      <Field label="Дүүрэг"><Select title="Дүүрэг" options={DISTRICTS.map((d) => [d.name, d.name] as const)} value={district} onChange={setDistrict} /></Field>
      {errors.all ? <Note icon="circle-alert" tone="red">{errors.all}</Note> : null}
      <Button label="Бүртгүүлэх" busy={busy} onPress={submit} />
    </Auth>
  );
}
