import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ReportRow } from '../../components/pieces';
import { RadiusSlider } from '../../components/Radius';
import { Screen } from '../../components/Screen';
import { Appear, Button, Chips, Empty, Failed, Field, Note, RowBones, SearchBar, Segments, Sheet, T } from '../../components/ui';
import { speciesName } from '../../lib/format';
import type { Kind, Report, Species } from '../../lib/types';
import { useNearby } from '../../lib/useNearby';
import { useTheme } from '../../theme';

export const matchesText = (r: Report, q: string) =>
  [r.name, r.breed, r.color, r.place, r.description, speciesName[r.species]].join(' ').toLowerCase().includes(q.trim().toLowerCase());

export default function Find() {
  useTheme();
  const router = useRouter();
  const { list, error, radius, center, reload } = useNearby(true);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<Kind>('lost');
  const [species, setSpecies] = useState<'all' | Species>('all');
  const [sheet, setSheet] = useState(false);

  const shown = (list ?? []).filter((r) => r.kind === kind && (species === 'all' || r.species === species) && matchesText(r, q))
    .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt));

  return (
    <Screen tab="find" root title="Амьтан хайх" onRefresh={reload}>
      <Segments options={[['lost', 'Алга болсон'], ['found', 'Олдсон']] as const} value={kind} onChange={setKind} />
      <Button label="Газрын зураг дээр харах" icon="map" kind="soft" onPress={() => router.push('/map')} />
      <SearchBar value={q} onChange={setQ} placeholder="Үүлдэр, өнгө, газар" onFilter={() => setSheet(true)} />
      {list ? <T v="small">{radius} км дотор {shown.length} {species === 'all' ? 'амьтан' : speciesName[species].toLowerCase()}</T> : null}
      {center.notice ? <Note icon="map-pin">{center.notice}</Note> : null}
      {error && list ? <Note icon="circle-alert" tone="red">{error}</Note> : null}
      {!list ? (error ? <Failed text={error} onRetry={reload} /> : <RowBones />) : shown.map((r, i) => <Appear key={r.id} index={i}><ReportRow report={r} onPress={() => router.push(`/pet/${r.id}`)} /></Appear>)}
      {list && !shown.length && !error ? (
        <Empty icon={list.length ? 'search' : 'paw-print'} title={list.length ? 'Ийм зар олдсонгүй' : 'Энд одоогоор зар алга'}
          text={list.length ? 'Өөр үг, өөр шүүлтүүрээр үзээрэй.' : 'Амьтнаа алдсан, эсвэл олсон бол эхний зарыг оруулаарай. Нэг зураг, газар хоёр хангалттай.'}>
          {list.length ? null : <Button label={kind === 'lost' ? 'Амьтан маань алга болсон' : 'Би амьтан олсон'} icon="plus" onPress={() => router.push(`/report?kind=${kind}`)} />}
          <Button label="Хайх зай өөрчлөх" icon="sliders-horizontal" kind="soft" onPress={() => setSheet(true)} /></Empty>
      ) : null}
      <Sheet open={sheet} onClose={() => setSheet(false)} title="Шүүлтүүр">
        <Field label="Амьтан"><Chips options={[['all', 'Бүгд'], ['dog', 'Нохой'], ['cat', 'Муур']] as const} value={species} onChange={setSpecies} /></Field>
        <RadiusSlider />
        <Button label="Харах" onPress={() => setSheet(false)} />
      </Sheet>
    </Screen>
  );
}
