import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Auth } from '../components/Auth';
import { Button, Field, Input, Row, T, TextLink, toast } from '../components/ui';
import { setState, useStore } from '../lib/store';

const digits = (s: string) => s.replace(/\D/g, '');

export default function Login() {
  const router = useRouter();
  const { account } = useStore();
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  function submit() {
    const text = id.trim().toLowerCase();
    if (!text) return setError('Утас эсвэл и-мэйлээ бичнэ үү.');
    const same = account && (account.email.toLowerCase() === text || (digits(text).length >= 8 && digits(account.phone) === digits(text)));
    if (!same) return setError('Энэ утсанд ийм бүртгэл алга. Бүртгүүлэх эсвэл жишээ бүртгэлээр үзнэ үү.');
    setState({ user: account });
  }
  return (
    <Auth title="Тавтай морил" text="Утас эсвэл и-мэйлээрээ нэвтэрнэ үү" swap={{ question: 'Бүртгэлгүй юу?', label: 'Бүртгүүлэх', onPress: () => router.replace('/register') }}>
      <Field label="Утас эсвэл и-мэйл" error={error}><Input icon="mail" bad={!!error} autoCapitalize="none" keyboardType="email-address" value={id} onChangeText={(t) => { setId(t); setError(''); }} placeholder="nomin@example.mn" /></Field>
      <Field label="Нууц үг" optional hint="Нэвтрэх сервер холбогдоогүй тул одоогоор шалгахгүй, хадгалахгүй."><Input icon="lock" secureTextEntry value={password} onChangeText={setPassword} placeholder="Хоосон үлдээж болно" /></Field>
      <Row><T v="small" style={{ flex: 1 }}>Энэ утсанд намайг сана</T><TextLink label="Нууц үг мартсан?" onPress={() => toast('Одоогоор нууц үг шаардлагагүй. Утас эсвэл и-мэйлээ бичээд орно уу.')} /></Row>
      <Button label="Нэвтрэх" onPress={submit} />
    </Auth>
  );
}
