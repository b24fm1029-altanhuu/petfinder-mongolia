import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ReportRow } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Button, Empty, Failed, RowBones } from '../components/ui';
import { listMine } from '../lib/reports';
import type { Report } from '../lib/types';
import { useTheme } from '../theme';

export default function Mine() {
  useTheme();
  const router = useRouter();
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => listMine().then((r) => { setReports(r); setError(''); }, (e: Error) => setError(e.message)), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return (
    <Screen tab="more" title="Миний зарууд" onRefresh={load}>
      {error ? <Failed text={error} onRetry={load} /> : !reports ? <RowBones /> : !reports.length ? (
        <Empty icon="flag" title="Зар оруулаагүй байна" text="Таны оруулсан зар энд харагдана.">
          <Button label="Алга болсон зар оруулах" icon="flag" onPress={() => router.push('/report?kind=lost')} />
        </Empty>
      ) : null}
      {reports?.map((r) => <ReportRow key={r.id} badge report={r} onPress={() => router.push(`/pet/${r.id}`)} />)}
    </Screen>
  );
}
