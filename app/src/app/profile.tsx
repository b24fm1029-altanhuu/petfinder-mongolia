import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, Chips, Field, Icon, Input, ItemRow, Row, SectionTitle, Sheet, StatTile, T, TextLink, toast } from '../components/ui';
import { ageOf, speciesName } from '../lib/format';
import { DISTRICTS } from '../lib/geo';
import { listMine } from '../lib/reports';
import { saveProfile } from '../lib/session';
import { setState, useStore } from '../lib/store';
import { color, themed, useTheme } from '../theme';

export default function Profile() {
  useTheme();
  const router = useRouter();
  const { user, pets } = useStore();
  const [reports, setReports] = useState(0);
  const [edit, setEdit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', district: '' });
  useFocusEffect(useCallback(() => { listMine().then((r) => setReports(r.filter((x) => !x.closed).length), () => {}); }, []));
  if (!user) return null;
  const active = reports;
  const openEdit = () => { setForm({ name: user.name, phone: user.phone, district: user.district }); setEdit(true); };
  async function save() {
    if (!form.name.trim()) return toast('Нэрээ бичнэ үү.');
    const next = { ...user!, name: form.name.trim(), phone: form.phone.trim(), district: form.district };
    setBusy(true);
    try {
      if (next.name !== user!.name || next.district !== user!.district) await saveProfile(next.name, next.district);
      setState({ user: next });
      setEdit(false);
    } catch (e) {
      toast((e as Error).message, true);
    }
    setBusy(false);
  }
  return (
    <Screen title="Миний мэдээлэл" action={{ icon: 'settings', label: 'Тохиргоо', onPress: () => router.push('/settings') }}>
      <View style={s.card}>
        <View style={s.avatar}><Icon name="user" size={36} stroke={1.4} /></View>
        <T v="h1">{user.name}</T>
        <T v="small">{user.district ? `Улаанбаатар, ${user.district} дүүрэг` : 'Улаанбаатар'}</T>
        <TextLink label="Засах" onPress={openEdit} />
      </View>
      <Row style={{ alignItems: 'stretch' }}>
        <StatTile icon="paw-print" value={String(pets.length)} label="Амьтан" onPress={() => router.dismissTo('/pets')} />
        <StatTile icon="flag" value={String(active)} label="Зар" onPress={() => router.push('/mine')} />
      </Row>
      <SectionTitle title="Миний амьтад" right={<TextLink label="Нэмэх" arrow onPress={() => router.push('/pet-form')} />} />
      {pets.map((p) => <ItemRow key={p.id} icon={p.species} title={p.name} text={`${p.breed || speciesName[p.species]} · ${ageOf(p.born)}`} onPress={() => { setState({ petId: p.id }); router.dismissTo('/pets'); }} />)}
      {pets.length ? null : <T v="small">Бүртгэлтэй амьтан алга.</T>}
      <SectionTitle title="Бүртгэл" />
      <ItemRow icon="flag" title="Миний зарууд" text={active ? `${active} зар` : 'Зар алга'} onPress={() => router.push('/mine')} />
      <ItemRow icon="mail" title="И-мэйл" text={user.email} />
      <ItemRow icon="phone" title="Утас" text={user.phone || 'Нэмээгүй'} onPress={openEdit} />
      <ItemRow icon="settings" title="Тохиргоо" text="Сануулга, байршил" onPress={() => router.push('/settings')} />
      <Sheet open={edit} onClose={() => setEdit(false)} title="Мэдээлэл засах">
        <Field label="Нэр"><Input icon="user" maxLength={40} value={form.name} onChangeText={(name) => setForm({ ...form, name })} /></Field>
        <Field label="Утас" hint="Зөвхөн энэ утсанд хадгална. Зар түгээх зурган дээр гаргаж болно."><Input icon="phone" keyboardType="phone-pad" value={form.phone} onChangeText={(phone) => setForm({ ...form, phone })} /></Field>
        <Field label="Дүүрэг"><Chips options={DISTRICTS.map((d) => d.name)} value={form.district} onChange={(district) => setForm({ ...form, district })} /></Field>
        <Button label="Хадгалах" icon="check" busy={busy} onPress={save} />
      </Sheet>
    </Screen>
  );
}

const s = themed(() => ({
  card: { alignItems: 'center', gap: 10, padding: 24, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: color.mint, alignItems: 'center', justifyContent: 'center' },
}));
