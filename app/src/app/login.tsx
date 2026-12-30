import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Auth, EmailField, PasswordField } from '../components/Auth';
import { Button, Note } from '../components/ui';
import { login } from '../lib/session';
import { useTheme } from '../theme';

export default function Login() {
  useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ why?: string; next?: string }>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!email.trim() || !password) return setError('И-мэйл, нууц үгээ бичнэ үү.');
    setBusy(true);
    setError('');
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <Auth title="Тавтай морил" swap={{ question: 'Бүртгэлгүй юу?', label: 'Бүртгүүлэх', onPress: () => router.replace({ pathname: '/register', params }) }}>
      <EmailField value={email} onChange={setEmail} />
      <PasswordField value={password} onChange={setPassword} onSubmit={submit} />
      {error ? <Note icon="circle-alert" tone="red">{error}</Note> : null}
      <Button label="Нэвтрэх" busy={busy} onPress={submit} />
    </Auth>
  );
}
