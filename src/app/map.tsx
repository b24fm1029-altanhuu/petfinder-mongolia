import { useRouter } from 'expo-router';
import { useState } from 'react';
import { MapView, openMaps, type Pin } from '../components/Map';
import { distanceLine, ReportRow } from '../components/pieces';
import { RadiusSheet, RadiusSlider } from '../components/Radius';
import { Screen } from '../components/Screen';
import { Button, Card, Chips, Empty, Icon, Loading, Note, Row, SearchBar, SectionTitle, T, TextLink, Toggle } from '../components/ui';
import { clinics } from '../data/samples';
import { titleOf } from '../lib/format';
import { setState, useStore } from '../lib/store';
import { useNearby } from '../lib/useNearby';
import { matchesText } from './(tabs)/find';

const FILTERS = [['all', 'Бүгд'], ['lost', 'Төөрсөн'], ['found', 'Олдсон'], ['clinic', 'Эмнэлэг']] as const;

export default function MapScreen() {
  const router = useRouter();
  const { list, error, radius, center, reload } = useNearby(true);
  const { nearby } = useStore().settings;
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>('all');
  const [sheet, setSheet] = useState(false);

  const shown = (list ?? []).filter((r) => (filter === 'all' || r.kind === filter) && matchesText(r, q));
  const places = filter === 'all' || filter === 'clinic' ? clinics.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase())) : [];
  const pins: Pin[] = [
    ...shown.map((r): Pin => ({ id: r.id, kind: r.kind, label: titleOf(r), latitude: r.latitude, longitude: r.longitude, onPress: () => router.push(`/pet/${r.id}`) })),
    ...places.map((c): Pin => ({ id: c.id, kind: 'clinic', label: c.name, latitude: c.latitude, longitude: c.longitude, onPress: () => router.push(`/vet/${c.id}`) })),
  ];

  return (
    <Screen tab="find" title="Газрын зураг" sub="Төөрсөн, олдсон амьтад" onRefresh={reload}>
      <SearchBar value={q} onChange={setQ} placeholder="Нэр, үүлдэр, байршлаар хайх" onFilter={() => setSheet(true)} />
      <Chips options={FILTERS} value={filter} onChange={setFilter} />
      <MapView center={center.coords} radiusKm={radius} height={460} places pins={pins} />
      <Row>
        <T v="caption" style={{ flex: 1 }}>Бүдүүвч зураг. Тэмдэгтийг бодит зай, зүгээр нь байрлуулсан.</T>
        <TextLink label="Google Maps" arrow onPress={() => openMaps(center.coords)} />
      </Row>
      {center.notice ? <Note icon="map-pin">{center.notice}</Note> : null}
      {error ? <Note icon="circle-alert" tone="red">{error}</Note> : null}
      <Card>
        <RadiusSlider />
        <Row>
          <Icon name="bell" />
          <T v="small" style={{ flex: 1 }}>Ойролцоох шинэ зарыг мэдэгдэх</T>
          <Toggle label="Ойролцоох шинэ зарыг мэдэгдэх" on={nearby} onChange={(on) => setState((s) => ({ settings: { ...s.settings, nearby: on } }))} />
        </Row>
      </Card>
      {filter === 'clinic' ? null : (
        <>
          <SectionTitle title="Хамгийн ойр" right={<TextLink label="Жагсаалт" arrow onPress={() => router.dismissTo('/find')} />} />
          {!list ? <Loading /> : shown.length ? shown.slice(0, 2).map((r) => <ReportRow key={r.id} report={r} line={distanceLine(r)} onPress={() => router.push(`/pet/${r.id}`)} />)
            : <Empty icon="map-pin" title="Ойролцоо зар алга" text="Радиусаа нэмээд үзээрэй." />}
        </>
      )}
      <Button label="Энд харсан гэж тэмдэглэх" icon="map-pin" onPress={() => router.push('/report?kind=found')} />
      <RadiusSheet open={sheet} onClose={() => setSheet(false)} />
    </Screen>
  );
}
