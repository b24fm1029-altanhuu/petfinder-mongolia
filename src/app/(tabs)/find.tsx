import { useRouter } from 'expo-router';
import { useState } from 'react';
import { MapView } from '../../components/Map';
import { ReportRow } from '../../components/pieces';
import { RadiusSheet } from '../../components/Radius';
import { Screen } from '../../components/Screen';
import { Button, Card, Chips, Empty, Loading, Note, SearchBar, T } from '../../components/ui';
import { speciesName, titleOf } from '../../lib/format';
import type { Report } from '../../lib/types';
import { useNearby } from '../../lib/useNearby';
import { color } from '../../theme';

const FILTERS = [['all', 'Бүгд'], ['lost', 'Төөрсөн'], ['found', 'Олдсон'], ['dog', 'Нохой'], ['cat', 'Муур']] as const;

export const matchesText = (r: Report, q: string) =>
  [r.name, r.breed, r.color, r.place, r.description, speciesName[r.species]].join(' ').toLowerCase().includes(q.trim().toLowerCase());

export default function Find() {
  const router = useRouter();
  const { list, error, radius, center, reload } = useNearby(true);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>('all');
  const [sheet, setSheet] = useState(false);
  const [all, setAll] = useState(false);

  const shown = (list ?? []).filter((r) => (filter === 'all' || r.kind === filter || r.species === filter) && matchesText(r, q))
    .sort((a, b) => Number(b.mine) - Number(a.mine) || b.lastSeenAt.localeCompare(a.lastSeenAt));
  const open = (r: Report) => router.push(`/pet/${r.id}`);

  return (
    <Screen tab="find" root title="Амьтан хайх" sub={list ? `${radius} км орчимд ${shown.length} зар байна` : 'Ойролцоох зарыг хайж байна'} onRefresh={reload}
      action={{ icon: 'map', label: 'Газрын зураг', onPress: () => router.push('/map') }}>
      <SearchBar value={q} onChange={setQ} placeholder="Нэр, үүлдэр, байршлаар хайх" onFilter={() => setSheet(true)} />
      <Chips options={FILTERS} value={filter} onChange={setFilter} />
      {center.notice ? <Note icon="map-pin">{center.notice}</Note> : null}
      {error ? <Note icon="circle-alert" tone="red">{error}</Note> : null}
      {!list ? <Loading /> : shown.length ? (all ? shown : shown.slice(0, 4)).map((r) => <ReportRow key={r.id} report={r} onPress={() => open(r)} />) : error ? null : (
        <Empty icon="search" title="Зар олдсонгүй" text="Шүүлтүүрээ өөрчлөх эсвэл радиусаа нэмээд үзээрэй.">
          <Button label="Радиус өөрчлөх" icon="sliders-horizontal" kind="soft" onPress={() => setSheet(true)} />
        </Empty>
      )}
      {!all && shown.length > 4 ? <Button label={`Бүх ${shown.length} зарыг харах`} kind="plain" onPress={() => setAll(true)} /> : null}
      <MapView center={center.coords} radiusKm={radius} height={300}
        pins={shown.map((r) => ({ id: r.id, kind: r.kind, label: titleOf(r), latitude: r.latitude, longitude: r.longitude, onPress: () => open(r) }))} />
      <Button label="Газрын зураг нээх" icon="map" kind="soft" onPress={() => router.push('/map')} />
      <Card title="Амьтан чинь төөрсөн үү?">
        <T v="small">Зар оруулмагц олдсон амьтдын зартай харьцуулна.</T>
        <Button label="Төөрсөн амьтан мэдээлэх" icon="flag" onPress={() => router.push('/report?kind=lost')} />
        <Button label="Олдсон амьтан мэдээлэх" icon="camera" kind="orange" onPress={() => router.push('/report?kind=found')} />
      </Card>
      <T v="caption" c={color.muted}>Нэр, газар нь зохиомол жишээ зарууд. Зураг: Oxford-IIIT Pet Dataset, CC BY-SA 4.0, засварласан.</T>
      <RadiusSheet open={sheet} onClose={() => setSheet(false)} />
    </Screen>
  );
}
