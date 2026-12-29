import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Auth } from '../components/Auth';
import { Button, Field, Input } from '../components/ui';
import { setState, useStore } from '../lib/store';

const digits = (s: string) => s.replace(/\D/g, '');

export default function Login() {
  const router = useRouter();
  const { account } = useStore();
  const [id, setId] = useState('');
  const [error, setError] = useState('');
  function submit() {
    const text = id.trim().toLowerCase();
    if (!text) return setError('Нэр эсвэл утсаа бичнэ үү.');
    const same = account && (account.name.toLowerCase() === text || account.email.toLowerCase() === text || (digits(text).length >= 8 && digits(account.phone) === digits(text)));
    if (!same) return setError('Энэ утсанд ийм бүртгэл алга.');
    setState({ user: account });
  }
  return (
    <Auth title="Тавтай морил" text="Бүртгүүлсэн нэр эсвэл утсаа бичнэ үү." swap={{ question: 'Бүртгэлгүй юу?', label: 'Бүртгүүлэх', onPress: () => router.replace('/register') }}>
      <Field label="Нэр эсвэл утас" error={error}><Input icon="user" bad={!!error} autoCapitalize="none" value={id} onChangeText={(t) => { setId(t); setError(''); }} placeholder="Номин" /></Field>
      <Button label="Орох" onPress={submit} />
    </Auth>
  );
}
