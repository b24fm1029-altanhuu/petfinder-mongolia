import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PetRow } from '../../components/PetRow';
import { Button, Empty, Note, T } from '../../components/ui';
import { listMine, usesApi } from '../../lib/reports';
import type { Report } from '../../lib/types';
import { color } from '../../theme';

export default function MineScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState('');

  useFocusEffect(useCallback(() => {
    let stale = false;
    setError('');
    listMine().then(
      (rows) => { if (!stale) setReports(rows); },
      (e: Error) => { if (!stale) { setReports([]); setError(e.message); } },
    );
    return () => { stale = true; };
  }, []));

  return (
    <FlatList
      data={reports ?? []}
      keyExtractor={(r) => r.id}
      renderItem={({ item }) => (
        <PetRow report={item} onPress={() => router.push({ pathname: '/pet/[id]', params: { id: item.id } })} />
      )}
      contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16, gap: 16 }}
      ListHeaderComponent={
        <View style={{ gap: 16 }}>
          <View>
            <T v="h1" accessibilityRole="header">Миний зар</T>
            <T v="small">Энэ утаснаас оруулсан зарууд</T>
          </View>
          {usesApi ? null : <Note>Одоогоор зар зөвхөн энэ утсанд хадгалагдана. Бусад хүнд харагдахгүй.</Note>}
          {error ? <Note icon="circle-alert" tone="red">{error}</Note> : null}
        </View>
      }
      ListEmptyComponent={
        !reports ? <ActivityIndicator color={color.brand} style={{ marginTop: 40 }} />
          : error ? undefined
          : (
            <Empty icon="flag" title="Зар оруулаагүй байна" text="Амьтан чинь төөрсөн бол зургийг нь оруулж мэдээлээрэй.">
              <Button label="Төөрсөн амьтан мэдээлэх" icon="flag" onPress={() => router.navigate('/report')} />
            </Empty>
          )
      }
    />
  );
}
