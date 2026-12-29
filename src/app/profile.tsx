import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, Chips, Field, Icon, Input, ItemRow, Row, SectionTitle, Sheet, StatTile, T, TextLink, toast } from '../components/ui';
import { ageOf, speciesName } from '../lib/format';
import { DISTRICTS } from '../lib/geo';
import { listMine } from '../lib/reports';
import { setState, useStore } from '../lib/store';
import { color } from '../theme';

export default function Profile() {
  const router = useRouter();
  const { user, pets, saved, ads } = useStore();
  const [reports, setReports] = useState(0);
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', district: '' });
  useFocusEffect(useCallback(() => { listMine().then((r) => setReports(r.filter((x) => x.status === 'lost').length), () => {}); }, []));
  if (!user) return null;
  const active = reports + ads.length;
  const openEdit = () => { setForm({ name: user.name, phone: user.phone, district: user.district }); setEdit(true); };
  function save() {
    if (!form.name.trim()) return toast('Нэрээ бичнэ үү.');
    const next = { ...user!, name: form.name.trim(), phone: form.phone.trim(), district: form.district };
    setState({ user: next, account: next });
    setEdit(false);
  }
  return (
    <Screen title="Миний профайл" action={{ icon: 'settings', label: 'Тохиргоо', onPress: () => router.push('/settings') }}>
      <View style={s.card}>
        <View style={s.avatar}><Icon name="user" size={36} stroke={1.4} /></View>
        <T v="h1">{user.name}</T>
        <T v="small">Улаанбаатар, {user.district} дүүрэг</T>
        <TextLink label="Засах" onPress={openEdit} />
      </View>
      <Row style={{ alignItems: 'stretch' }}>
        <StatTile icon="paw-print" value={String(pets.length)} label="Амьтан" onPress={() => router.dismissTo('/pets')} />
        <StatTile icon="flag" value={String(active)} label="Идэвхтэй зар" onPress={() => router.push('/mine')} />
        <StatTile icon="heart" value={String(saved.length)} label="Хадгалсан" onPress={() => router.push('/adopt')} />
      </Row>
      <SectionTitle title="Миний амьтад" right={<TextLink label="Нэмэх" arrow onPress={() => router.push('/pet-form')} />} />
      {pets.map((p) => <ItemRow key={p.id} icon={p.species} title={p.name} text={`${p.breed || speciesName[p.species]} · ${ageOf(p.born)}`} onPress={() => { setState({ petId: p.id }); router.dismissTo('/pets'); }} />)}
      {pets.length ? null : <T v="small">Бүртгэлтэй амьтан алга.</T>}
      <SectionTitle title="Бүртгэл" />
      <ItemRow icon="flag" title="Миний зарууд" text={active ? `${active} идэвхтэй` : 'Зар алга'} onPress={() => router.push('/mine')} />
      <ItemRow icon="phone" title="Утасны дугаар" text={user.phone || 'Нэмээгүй'} onPress={openEdit} />
      <ItemRow icon="settings" title="Тохиргоо" text="Мэдэгдэл, нууцлал" onPress={() => router.push('/settings')} />
      <ItemRow icon="layout-dashboard" title="Админ самбар" text="Жишээ өгөгдөл" onPress={() => router.push('/admin')} />
      <Sheet open={edit} onClose={() => setEdit(false)} title="Профайл засах">
        <Field label="Нэр"><Input icon="user" value={form.name} onChangeText={(name) => setForm({ ...form, name })} /></Field>
        <Field label="Утасны дугаар"><Input icon="phone" keyboardType="phone-pad" value={form.phone} onChangeText={(phone) => setForm({ ...form, phone })} /></Field>
        <Field label="Дүүрэг"><Chips options={DISTRICTS.map((d) => d.name)} value={form.district} onChange={(district) => setForm({ ...form, district })} /></Field>
        <Button label="Хадгалах" icon="check" onPress={save} />
      </Sheet>
    </Screen>
  );
}

const s = StyleSheet.create({
  card: { alignItems: 'center', gap: 10, padding: 24, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: color.mint, alignItems: 'center', justifyContent: 'center' },
});
