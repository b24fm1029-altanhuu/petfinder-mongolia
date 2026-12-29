import { useRouter } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Chip, Field, Icon, IconButton, Input, Note, T } from '../../components/ui';
import { formatDate } from '../../lib/format';
import { DISTRICTS, getMyCoords } from '../../lib/geo';
import { pickPhoto } from '../../lib/photo';
import { createReport, usesApi } from '../../lib/reports';
import type { Coords, Species } from '../../lib/types';
import { color } from '../../theme';

const DAY = 24 * 3600_000;
const blank = {
  photoUri: '', species: 'dog' as Species, name: '', description: '', place: '',
  daysAgo: 0, gps: null as Coords | null, district: '',
};
type Errors = Partial<Record<'photo' | 'description' | 'place' | 'location', string>>;

export default function ReportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState<'' | 'photo' | 'gps' | 'save'>('');

  // Талбар өөрчлөгдмөгц түүний алдааны бичвэрийг арилгана.
  const set = (patch: Partial<typeof blank>) => {
    setForm((f) => ({ ...f, ...patch }));
    setErrors((e) => ({
      photo: 'photoUri' in patch ? undefined : e.photo,
      description: 'description' in patch ? undefined : e.description,
      place: 'place' in patch ? undefined : e.place,
      location: 'gps' in patch || 'district' in patch ? undefined : e.location,
    }));
    setFailure('');
  };

  async function choosePhoto(from: 'camera' | 'library') {
    setBusy('photo');
    setFailure('');
    try {
      const photoUri = await pickPhoto(from);
      if (photoUri) set({ photoUri });
    } catch (e) {
      setFailure((e as Error).message);
    }
    setBusy('');
  }

  async function toggleGps(on: boolean) {
    if (!on) return set({ gps: null });
    setBusy('gps');
    const gps = await getMyCoords();
    set({ gps });
    if (!gps) setErrors((e) => ({ ...e, location: 'Байршил олдсонгүй. Доороос дүүргээ сонгоно уу.' }));
    setBusy('');
  }

  async function submit() {
    const coords = form.gps ?? DISTRICTS.find((d) => d.name === form.district)?.coords;
    const photoUri = form.photoUri.trim();
    const found: Errors = {};
    if (!photoUri) found.photo = usesApi ? 'Зургийн холбоосоо оруулна уу.' : 'Амьтныхаа зургийг оруулна уу.';
    else if (usesApi && !/^https?:\/\/\S+\.\S+/.test(photoUri)) found.photo = 'Холбоос https:// гэж эхэлнэ.';
    if (!form.description.trim()) found.description = 'Үүлдэр, өнгө, онцгой тэмдгийг нь бичнэ үү.';
    if (!form.place.trim()) found.place = 'Сүүлд харагдсан газраа бичнэ үү.';
    if (!coords) found.location = 'GPS-ээ асаах, эсвэл дүүргээ сонгоно уу.';
    setErrors(found);
    setFailure('');
    if (!coords || Object.keys(found).length) {
      setFailure('Улаанаар тэмдэглэсэн хэсгийг бөглөнө үү.');
      return;
    }

    setBusy('save');
    try {
      const report = await createReport({
        ...coords, photoUri, species: form.species, name: form.name.trim(), place: form.place.trim(),
        description: form.description.trim(),
        lastSeenAt: new Date(Date.now() - form.daysAgo * DAY).toISOString(),
      });
      setForm(blank);
      scroll.current?.scrollTo({ y: 0, animated: false });
      router.navigate('/mine');
      router.push({ pathname: '/pet/[id]', params: { id: report.id, created: '1' } });
    } catch (e) {
      setFailure((e as Error).message);
    }
    setBusy('');
  }

  const day = new Date(Date.now() - form.daysAgo * DAY);
  const dayName = ['Өнөөдөр', 'Өчигдөр'][form.daysAgo] ?? `${form.daysAgo} хоногийн өмнө`;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16, gap: 16 }}>
        <View>
          <T v="h1" accessibilityRole="header">Төөрсөн амьтан мэдээлэх</T>
          <T v="small">Мэдээлэл тодорхой байх тусам хурдан олдоно</T>
        </View>

        {usesApi ? (
          <Card>
            <Field label="Зургийн холбоос" error={errors.photo}>
              <Input value={form.photoUri} onChangeText={(photoUri) => set({ photoUri })} bad={!!errors.photo}
                placeholder="https://…" autoCapitalize="none" autoCorrect={false} keyboardType="url" />
            </Field>
            <Note>Серверт зураг хадгалах хэсэг хараахан байхгүй тул интернэтэд байгаа зургийн холбоос хэрэгтэй.</Note>
          </Card>
        ) : (
          <View style={{ gap: 8 }}>
            <View style={[s.photoBox, !!errors.photo && { borderColor: color.red }]}>
              {form.photoUri ? (
                <Image source={{ uri: form.photoUri }} style={s.photo} resizeMode="cover" accessibilityLabel="Сонгосон зураг" />
              ) : (
                <View style={s.photoHint}>
                  <View style={s.photoIcon}>
                    {busy === 'photo' ? <ActivityIndicator color={color.brand} /> : <Icon name="camera" size={24} tint={color.brand} />}
                  </View>
                  <T v="smallBold" style={{ color: color.brand }}>Тод зураг оруулах</T>
                  <T v="caption">Нүүр, бүтэн бие, онцгой тэмдэг</T>
                </View>
              )}
              <View style={{ flexDirection: 'row', gap: 8, padding: 12 }}>
                <View style={{ flex: 1 }}>
                  <Button label="Зураг авах" icon="camera" disabled={!!busy} onPress={() => choosePhoto('camera')} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button label="Сангаас" icon="image" kind="orange" disabled={!!busy} onPress={() => choosePhoto('library')} />
                </View>
              </View>
            </View>
            {errors.photo ? <T v="small" style={{ color: color.red }}>{errors.photo}</T> : null}
          </View>
        )}

        <Card style={{ gap: 16 }}>
          <T v="h2">Амьтны мэдээлэл</T>
          <Field label="Төрөл">
            <View style={s.chips}>
              <Chip label="Нохой" on={form.species === 'dog'} onPress={() => set({ species: 'dog' })} />
              <Chip label="Муур" on={form.species === 'cat'} onPress={() => set({ species: 'cat' })} />
            </View>
          </Field>
          <Field label="Нэр" optional>
            <Input value={form.name} onChangeText={(name) => set({ name })} placeholder="Жишээ нь Хасар" maxLength={40} />
          </Field>
          <Field label="Онцгой шинж тэмдэг" error={errors.description}>
            <Input value={form.description} onChangeText={(description) => set({ description })} bad={!!errors.description}
              placeholder="Үүлдэр, өнгө, хүзүүвч, зан араншин" multiline maxLength={500} />
          </Field>
        </Card>

        <Card style={{ gap: 16 }}>
          <T v="h2">Сүүлд харагдсан</T>
          <Field label="Газрын нэр" error={errors.place}>
            <Input value={form.place} onChangeText={(place) => set({ place })} bad={!!errors.place}
              placeholder="Жишээ нь Зайсан, 19-р байрны гадаа" maxLength={100} />
          </Field>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <T v="smallBold">Одоогийн GPS байршлыг ашиглах</T>
              <T v="caption">Төөрсөн газартаа байгаа бол асаана уу</T>
            </View>
            {busy === 'gps' ? <ActivityIndicator color={color.brand} /> : (
              <Switch value={!!form.gps} onValueChange={toggleGps} accessibilityLabel="Одоогийн GPS байршлыг ашиглах"
                trackColor={{ true: color.brand, false: '#C9D2CB' }} thumbColor="#FFFFFF" />
            )}
          </View>
          {form.gps ? null : (
            <Field label="Эсвэл дүүргээ сонгоно уу" error={errors.location}>
              <View style={s.chips}>
                {DISTRICTS.map((d) => (
                  <Chip key={d.name} label={d.name} on={form.district === d.name} onPress={() => set({ district: d.name })} />
                ))}
              </View>
              <T v="caption">Зайг дүүргийн төвөөс ойролцоогоор тооцно.</T>
            </Field>
          )}
          <Field label="Огноо">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <IconButton name="chevron-left" label="Өмнөх өдөр" onPress={() => set({ daysAgo: form.daysAgo + 1 })} />
              <View style={{ flex: 1, alignItems: 'center' }}>
                <T v="bold">{dayName}</T>
                <T v="caption">{formatDate(day)}</T>
              </View>
              <IconButton name="chevron-right" label="Дараагийн өдөр" onPress={() => set({ daysAgo: Math.max(0, form.daysAgo - 1) })} />
            </View>
          </Field>
        </Card>

        {failure ? <Note icon="circle-alert" tone="red">{failure}</Note> : null}
        <Button label="Зар нийтлэх" icon="send" busy={busy === 'save'} disabled={!!busy} onPress={submit} />
        {usesApi ? null : <T v="caption" style={{ textAlign: 'center' }}>Туршилтын хувилбар: зар зөвхөн энэ утсанд хадгалагдана.</T>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  photoBox: { borderWidth: 1, borderColor: '#4F7A69', borderRadius: 12, backgroundColor: color.mint, overflow: 'hidden' },
  photo: { width: '100%', height: 260 },
  photoHint: { alignItems: 'center', gap: 6, paddingTop: 28, paddingBottom: 12 },
  photoIcon: { width: 48, height: 48, borderRadius: 12, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
