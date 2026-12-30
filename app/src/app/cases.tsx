import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Screen } from '../components/Screen';
import { Empty, Failed, ItemRow, RowBones } from '../components/ui';
import { listCases, type Case } from '../lib/cases';
import { timeAgo } from '../lib/format';
import { useTheme } from '../theme';

/** Эмчид илгээсэн, эсвэл (эмч бол) ирсэн асуултууд. */
export default function Cases() {
  useTheme();
  const router = useRouter();
  const [list, setList] = useState<Case[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => listCases().then((r) => { setList(r); setError(''); }, (e: Error) => setError(e.message)), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return (
    <Screen title="Эмчийн зөвлөгөө" onRefresh={load}>
      {!list ? (error ? <Failed text={error} onRetry={load} /> : <RowBones size={44} />) : list.map((c) => (
        <ItemRow key={c.id} icon="stethoscope" title={/Шинж тэмдэг: (.*)/.exec(c.body)?.[1]?.replace(/^./, (x) => x.toUpperCase()) ?? 'Асуулт'} text={timeAgo(c.created_at)} onPress={() => router.push(`/case/${c.id}`)} />
      ))}
      {list && !list.length ? <Empty icon="stethoscope" title="Асуулт алга" text="Илгээсэн, ирсэн асуултууд энд гарна." /> : null}
    </Screen>
  );
}
