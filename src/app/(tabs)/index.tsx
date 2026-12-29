import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PetRow } from '../../components/PetRow';
import { Button, Chip, Empty, IconButton, Input, Note, T } from '../../components/ui';
import { titleOf } from '../../lib/format';
import { distanceKm, getMyCoords, UB_CENTER } from '../../lib/geo';
import { listNearby, usesApi } from '../../lib/reports';
import type { Coords, Report, Species, Status } from '../../lib/types';
import { color } from '../../theme';

const RADII = [5, 10, 25];

export default function SearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [center, setCenter] = useState<Coords | null>(null);
  const [notice, setNotice] = useState('');
  const [status, setStatus] = useState<Status>('lost');
  const [species, setSpecies] = useState<Species | undefined>();
  const [radiusKm, setRadiusKm] = useState(10);
  const [text, setText] = useState('');
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState('');

  const locate = useCallback(async () => {
    setCenter(null);
    setNotice('');
    const me = await getMyCoords();
    if (!me) {
      setNotice('Байршил олдсонгүй тул Сүхбаатарын талбайгаас хайж байна. Утасныхаа байршлыг асаагаад дээрх товчийг дарна уу.');
      setCenter(UB_CENTER);
    } else if (!usesApi && distanceKm(me, UB_CENTER) > 50) {
      setNotice('Жишээ зарууд Улаанбаатарт байгаа тул Сүхбаатарын талбайгаас хайж байна.');
      setCenter(UB_CENTER);
    } else {
      setCenter(me);
    }
  }, []);

  useEffect(() => {
    locate();
  }, [locate]);

  // Шүүлтүүр өөрчлөгдөх, эсвэл энэ дэлгэц рүү буцаж ирэх бүрд дахин уншина.
  const load = useCallback(() => {
    if (!center) return;
    let stale = false;
    setError('');
    listNearby({ ...center, radiusKm, status, species }).then(
      (rows) => { if (!stale) setReports(rows); },
      (e: Error) => { if (!stale) { setReports([]); setError(e.message); } },
    );
    return () => { stale = true; };
  }, [center, radiusKm, status, species]);
  useFocusEffect(load);

  const needle = text.trim().toLowerCase();
  const shown = (reports ?? []).filter((r) =>
    [titleOf(r), r.place, r.description].join(' ').toLowerCase().includes(needle));
  const loading = !center || !reports;

  return (
    <FlatList
      data={loading ? [] : shown}
      keyExtractor={(r) => r.id}
      renderItem={({ item }) => (
        <PetRow report={item} onPress={() => router.push({ pathname: '/pet/[id]', params: { id: item.id } })} />
      )}
      contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16, gap: 16 }}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={{ gap: 16 }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <T v="h1" accessibilityRole="header">Амьтан хайх</T>
              <T v="small">{loading ? 'Ойролцоох заруудыг хайж байна…' : `${radiusKm} км орчимд ${shown.length} зар байна`}</T>
            </View>
            <IconButton name="refresh-cw" label="Байршлыг шинэчлэх" onPress={locate} />
          </View>
          <Input value={text} onChangeText={setText} placeholder="Нэр, үүлдэр, газраар хайх"
            accessibilityLabel="Зар хайх" returnKeyType="search" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Chip label="Төөрсөн" on={status === 'lost'} onPress={() => setStatus('lost')} />
            <Chip label="Олдсон" on={status === 'found'} onPress={() => setStatus('found')} />
            <Chip label="Нохой" on={species === 'dog'} onPress={() => setSpecies(species === 'dog' ? undefined : 'dog')} />
            <Chip label="Муур" on={species === 'cat'} onPress={() => setSpecies(species === 'cat' ? undefined : 'cat')} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <T v="small">Радиус</T>
            {RADII.map((km) => (
              <Chip key={km} label={`${km} км`} on={radiusKm === km} onPress={() => setRadiusKm(km)} />
            ))}
          </View>
          {notice ? <Note icon="map-pin" tone="orange">{notice}</Note> : null}
          {error ? <Note icon="circle-alert" tone="red">{error}</Note> : null}
          {error ? <Button label="Дахин оролдох" icon="refresh-cw" kind="soft" onPress={load} /> : null}
        </View>
      }
      ListEmptyComponent={
        loading ? <ActivityIndicator color={color.brand} style={{ marginTop: 40 }} />
          : error ? undefined
          : <Empty icon="search" title="Зар олдсонгүй" text="Радиусаа томруулах, эсвэл шүүлтүүрээ өөрчлөөд үзээрэй." />
      }
      ListFooterComponent={
        usesApi || loading ? undefined
          : <T v="caption">«Жишээ» тэмдэгтэй зарууд зохиомол. Зураг: Oxford-IIIT Pet Dataset, CC BY-SA 4.0, засварласан.</T>
      }
    />
  );
}
