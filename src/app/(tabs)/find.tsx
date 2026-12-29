import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ReportRow } from '../../components/pieces';
import { RadiusSlider } from '../../components/Radius';
import { Screen } from '../../components/Screen';
import { Button, Chips, Empty, Field, Loading, Note, SearchBar, Segments, Sheet, T } from '../../components/ui';
import { speciesName } from '../../lib/format';
import type { Kind, Report, Species } from '../../lib/types';
import { useNearby } from '../../lib/useNearby';

export const matchesText = (r: Report, q: string) =>
  [r.name, r.breed, r.color, r.place, r.description, speciesName[r.species]].join(' ').toLowerCase().includes(q.trim().toLowerCase());

export default function Find() {
  const router = useRouter();
  const { list, error, radius, center, reload } = useNearby(true);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<Kind>('lost');
  const [species, setSpecies] = useState<'all' | Species>('all');
  const [sheet, setSheet] = useState(false);

  const shown = (list ?? []).filter((r) => r.kind === kind && (species === 'all' || r.species === species) && matchesText(r, q))
    .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt));

  return (
    <Screen tab="find" root title="Амьтан хайх" onRefresh={reload} action={{ icon: 'map', label: 'Газрын зураг', onPress: () => router.push('/map') }}>
      <Segments options={[['lost', 'Алга болсон'], ['found', 'Олдсон']] as const} value={kind} onChange={setKind} />
      <SearchBar value={q} onChange={setQ} placeholder="Үүлдэр, өнгө, газар" onFilter={() => setSheet(true)} />
      {list ? <T v="small">{radius} км дотор {shown.length} {species === 'all' ? 'амьтан' : speciesName[species].toLowerCase()}</T> : null}
      {center.notice ? <Note icon="map-pin">{center.notice}</Note> : null}
      {error ? <Note icon="circle-alert" tone="red">{error}</Note> : null}
      {!list ? <Loading /> : shown.map((r) => <ReportRow key={r.id} report={r} onPress={() => router.push(`/pet/${r.id}`)} />)}
      {list && !shown.length && !error ? (
        <Empty icon="search" title="Зар олдсонгүй" text="Хайх зайгаа нэмээд үзээрэй."><Button label="Хайх зай өөрчлөх" icon="sliders-horizontal" kind="soft" onPress={() => setSheet(true)} /></Empty>
      ) : null}
      {list?.some((r) => r.sample) ? <T v="caption">Жишээ зарууд. Зураг: Oxford-IIIT Pet Dataset, CC BY-SA 4.0, засварласан.</T> : null}
      <Sheet open={sheet} onClose={() => setSheet(false)} title="Шүүлтүүр">
        <Field label="Амьтан"><Chips options={[['all', 'Бүгд'], ['dog', 'Нохой'], ['cat', 'Муур']] as const} value={species} onChange={setSpecies} /></Field>
        <RadiusSlider />
        <Button label="Харах" onPress={() => setSheet(false)} />
      </Sheet>
    </Screen>
  );
}
