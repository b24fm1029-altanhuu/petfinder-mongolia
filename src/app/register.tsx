import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Auth } from '../components/Auth';
import { Button, Field, Input, Row, Select, T, Toggle, toast } from '../components/ui';
import { DISTRICTS } from '../lib/geo';
import { signUp } from '../lib/store';

export default function Register() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [district, setDistrict] = useState(DISTRICTS[0]!.name);
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  function submit() {
    const bad: Record<string, string> = {};
    if (!name.trim()) bad.name = 'Нэрээ бичнэ үү.';
    if (phone.replace(/\D/g, '').length < 8) bad.phone = 'Утасны 8 оронтой дугаараа бичнэ үү.';
    setErrors(bad);
    if (Object.keys(bad).length) return;
    if (!agree) return toast('Мэдээлэл утсанд хадгалагдахыг зөвшөөрнө үү.');
    signUp({ name: name.trim(), phone: phone.trim(), email: email.trim(), district });
  }
  return (
    <Auth title="Бүртгүүлэх" text="Нэг минутад бүртгэлээ үүсгээрэй" swap={{ question: 'Бүртгэлтэй юу?', label: 'Нэвтрэх', onPress: () => router.replace('/login') }}>
      <Field label="Нэр" error={errors.name}><Input icon="user" bad={!!errors.name} value={name} onChangeText={(t) => { setName(t); setErrors((e) => ({ ...e, name: '' })); }} placeholder="Номин" autoComplete="name" /></Field>
      <Field label="Утасны дугаар" error={errors.phone}><Input icon="phone" bad={!!errors.phone} keyboardType="phone-pad" value={phone} onChangeText={(t) => { setPhone(t); setErrors((e) => ({ ...e, phone: '' })); }} placeholder="9900 0000" autoComplete="tel" /></Field>
      <Field label="И-мэйл" optional><Input icon="mail" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} placeholder="nomin@example.mn" autoComplete="email" /></Field>
      <Field label="Дүүрэг"><Select title="Дүүрэг" options={DISTRICTS.map((d) => [d.name, d.name] as const)} value={district} onChange={setDistrict} /></Field>
      <Row><Toggle label="Зөвшөөрөх" on={agree} onChange={setAgree} /><T v="caption" style={{ flex: 1 }}>Мэдээлэл зөвхөн энэ утсанд хадгалагдахыг зөвшөөрч байна. Нууц үг одоогоор шаардлагагүй.</T></Row>
      <Button label="Бүртгэл үүсгэх" onPress={submit} />
    </Auth>
  );
}
