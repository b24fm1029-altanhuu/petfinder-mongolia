import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../components/Screen';
import { SitRow } from '../components/sitting';
import { Button, Empty, Failed, Note, RowBones, SectionTitle, Select } from '../components/ui';
import { DISTRICTS } from '../lib/geo';
import { listSits, type Sit } from '../lib/sits';
import { useTheme } from '../theme';

/** Амьтнаа түр харуулах зарууд. */
export default function Sits() {
  useTheme();
  const router = useRouter();
  const [data, setData] = useState<{ open: Sit[]; mine: Sit[] } | null>(null);
  const [error, setError] = useState('');
  const [district, setDistrict] = useState('');
  const load = useCallback(() => listSits().then((r) => { setData(r); setError(''); }, (e: Error) => setError(e.message)), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const open = (data?.open ?? []).filter((x) => !district || x.district === district);
  return (
    <Screen tab="home" title="Амьтан харуулах" onRefresh={load}>
      <Button label="Амьтнаа харуулах хүн хайх" icon="plus" onPress={() => router.push('/sit-form')} />
      {error && data ? <Note icon="circle-alert" tone="red">{error}</Note> : null}
      {!data ? (error ? <Failed text={error} onRetry={load} /> : <RowBones size={84} />) : (
        <>
          {data.mine.length ? (
            <View style={{ gap: 12 }}>
              <SectionTitle title="Миний" />
              {data.mine.map((x) => <SitRow key={x.id} sit={x} badge onPress={() => router.push(`/sit/${x.id}`)} />)}
            </View>
          ) : null}
          <View style={{ gap: 12 }}>
            <SectionTitle title="Харах хүн хэрэгтэй" />
            {data.open.length ? <Select title="Дүүрэг" options={[['', 'Бүх дүүрэг'], ...DISTRICTS.map((d) => [d.name, d.name] as const)]} value={district} onChange={setDistrict} /> : null}
            {open.map((x) => <SitRow key={x.id} sit={x} onPress={() => router.push(`/sit/${x.id}`)} />)}
            {open.length ? null : <Empty icon="paw-print" title={district ? 'Энэ дүүрэгт зар алга' : 'Одоогоор зар алга'} text="Хэн нэгэн амьтнаа харуулах хүн хайвал энд гарна." />}
          </View>
        </>
      )}
    </Screen>
  );
}
