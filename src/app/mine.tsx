import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ReportRow } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Button, Empty, ItemRow, Loading, Note, SectionTitle } from '../components/ui';
import { formatMoney } from '../lib/format';
import { listMine } from '../lib/reports';
import { useStore } from '../lib/store';
import type { Report } from '../lib/types';
import { adBadge } from './market';

export default function Mine() {
  const router = useRouter();
  const { ads } = useStore();
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => { listMine().then((r) => { setReports(r); setError(''); }, (e: Error) => { setReports([]); setError(e.message); }); }, []));
  return (
    <Screen tab="find" title="Миний зарууд" sub="Энэ утаснаас оруулсан" action={null}>
      {error ? <Note icon="circle-alert" tone="red">{error}</Note> : null}
      {!reports ? <Loading /> : !reports.length && !ads.length && !error ? (
        <Empty icon="flag" title="Зар оруулаагүй байна" text="Төөрсөн, олдсон амьтан мэдээлэх эсвэл үрчлүүлэх зар оруулаарай.">
          <Button label="Төөрсөн амьтан мэдээлэх" icon="flag" onPress={() => router.push('/report?kind=lost')} />
        </Empty>
      ) : null}
      {reports?.length ? <SectionTitle title="Төөрсөн, олдсон" /> : null}
      {reports?.map((r) => <ReportRow key={r.id} report={r} onPress={() => router.push(`/pet/${r.id}`)} />)}
      {ads.length ? <SectionTitle title="Бусад зар" /> : null}
      {ads.map((a) => <ItemRow key={a.id} icon="megaphone" title={a.title} text={`${adBadge(a)} · ${formatMoney(a.price)}`} onPress={() => router.push(`/ad/${a.id}`)} />)}
    </Screen>
  );
}
