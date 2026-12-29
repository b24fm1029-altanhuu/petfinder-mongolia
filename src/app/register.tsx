import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Auth } from '../components/Auth';
import { Button, Field, Input, Select } from '../components/ui';
import { DISTRICTS } from '../lib/geo';
import { signUp } from '../lib/store';

export default function Register() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState(DISTRICTS[0]!.name);
  const [errors, setErrors] = useState<Record<string, string>>({});
  function submit() {
    const bad: Record<string, string> = {};
    if (!name.trim()) bad.name = 'Нэрээ бичнэ үү.';
    if (phone.trim() && phone.replace(/\D/g, '').length < 8) bad.phone = '8 оронтой дугаар бичнэ үү.';
    setErrors(bad);
    if (Object.keys(bad).length) return;
    signUp({ name: name.trim(), phone: phone.trim(), email: '', district });
  }
  return (
    <Auth title="Танилцъя" text="Мэдээлэл тань зөвхөн энэ утсанд хадгалагдана." swap={{ question: 'Бүртгэлтэй юу?', label: 'Нэвтрэх', onPress: () => router.replace('/login') }}>
      <Field label="Таны нэр" error={errors.name}><Input icon="user" bad={!!errors.name} value={name} onChangeText={(t) => { setName(t); setErrors((e) => ({ ...e, name: '' })); }} placeholder="Номин" autoComplete="name" /></Field>
      <Field label="Утас" optional hint="Алга болсон амьтны зар дээр ашиглана." error={errors.phone}><Input icon="phone" bad={!!errors.phone} keyboardType="phone-pad" value={phone} onChangeText={(t) => { setPhone(t); setErrors((e) => ({ ...e, phone: '' })); }} placeholder="9900 0000" autoComplete="tel" /></Field>
      <Field label="Дүүрэг"><Select title="Дүүрэг" options={DISTRICTS.map((d) => [d.name, d.name] as const)} value={district} onChange={setDistrict} /></Field>
      <Button label="Үргэлжлүүлэх" onPress={submit} />
    </Auth>
  );
}
