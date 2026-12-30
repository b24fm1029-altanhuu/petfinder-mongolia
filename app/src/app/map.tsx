import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Bounds, MapPin } from '../components/mapTypes';
import { PetMap } from '../components/PetMap';
import { ReportRow } from '../components/pieces';
import { useBack } from '../components/Screen';
import { Appear, Button, Chip, IconButton, Loading, Row, T, TextLink, toast } from '../components/ui';
import { titleOf } from '../lib/format';
import { locate, useCenter } from '../lib/geo';
import { listArea } from '../lib/reports';
import type { Kind, Report } from '../lib/types';
import { color, shadow, themed, useTheme } from '../theme';

const FILTERS = [['all', 'Бүгд'], ['lost', 'Алга болсон'], ['found', 'Олдсон']] as const;
const SPAN = 14;

export default function MapScreen() {
  useTheme();
  const router = useRouter();
  const goBack = useBack();
  const { top, bottom } = useSafeAreaInsets();
  const center = useCenter(true);
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | Kind>('all');
  const [chosen, setChosen] = useState('');
  const [goTo, setGoTo] = useState<{ at: typeof center.coords } | null>(null);
  const area = useRef<Bounds | null>(null);
  const turn = useRef(0);

  const load = useCallback(async () => {
    if (!area.current) return;
    const mine = ++turn.current;
    try {
      const rows = await listArea(area.current);
      if (mine === turn.current) { setReports(rows); setError(''); }
    } catch (e) {
      if (mine === turn.current) setError((e as Error).message);
    }
  }, []);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const moved = (_: unknown, bounds: Bounds) => {
    area.current = bounds;
    clearTimeout(timer.current);
    timer.current = setTimeout(load, 300);
  };

  // Нэг цэг дээрх (жишээ нь зөвхөн дүүргийг нь сонгосон) заруудыг нэг тэмдэгт болгоно.
  const groups = useMemo(() => {
    const map = new Map<string, Report[]>();
    for (const r of reports ?? []) {
      if (filter !== 'all' && r.kind !== filter) continue;
      const at = `${r.latitude},${r.longitude}`;
      map.set(at, [...(map.get(at) ?? []), r]);
    }
    return map;
  }, [reports, filter]);
  const pins: MapPin[] = [...groups].map(([id, [first, ...rest]]) => ({
    id, latitude: first!.latitude, longitude: first!.longitude, kind: first!.kind, photo: first!.photo, count: rest.length + 1, selected: id === chosen,
    label: rest.length ? `${rest.length + 1} зар` : titleOf(first!),
  }));
  const picked = groups.get(chosen) ?? [];

  async function toMe() {
    const { notice, coords } = await locate();
    if (notice) toast(notice, true);
    setGoTo({ at: coords });
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.page }}>
      {center.ready ? (
        <PetMap center={center.coords} spanKm={SPAN} me={center.notice ? null : center.coords} pins={pins} goTo={goTo} onPin={setChosen} onEmpty={() => setChosen('')} onMove={moved} style={StyleSheet.absoluteFill} />
      ) : <View style={{ flex: 1, justifyContent: 'center' }}><Loading /><T v="small" style={{ textAlign: 'center' }}>Байршлыг тогтоож байна…</T></View>}

      <View pointerEvents="box-none" style={{ position: 'absolute', top: top + 8, left: 16, right: 16, gap: 10 }}>
        <Row style={{ gap: 8 }}>
          <IconButton name="chevron-left" label="Буцах" onPress={goBack} />
          <View style={{ flex: 1 }} />
          <IconButton name="locate-fixed" label="Миний байршил" onPress={toMe} />
        </Row>
        <Row style={{ gap: 8 }}>{FILTERS.map(([key, label]) => <Chip key={key} label={label} on={filter === key} onPress={() => { setFilter(key); setChosen(''); }} />)}</Row>
      </View>

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(bottom, 28), gap: 10 }}>
        {error ? <View style={s.pill}><Row><T v="small" c={color.red} style={{ flex: 1 }}>{error}</T><TextLink label="Дахин" onPress={load} /></Row></View> : null}
        {picked.length ? (
          <Appear key={chosen}>
            <View style={{ gap: 8 }}>
              {picked.slice(0, 3).map((r) => <ReportRow key={r.id} report={r} onPress={() => router.push(`/pet/${r.id}`)} />)}
              {picked.length > 3 ? <Button label={`Бүгдийг жагсаалтаар харах (${picked.length})`} kind="outline" onPress={() => router.dismissTo('/find')} /> : null}
            </View>
          </Appear>
        ) : reports && !error ? (
          <Pressable disabled style={s.pill}><T v="smallBold" style={{ textAlign: 'center' }}>{groups.size ? 'Зураг дээр дарж дэлгэрэнгүйг харна' : 'Энд зар алга. Зургийг хөдөлгөөд үзээрэй.'}</T></Pressable>
        ) : null}
      </View>
    </View>
  );
}

const s = themed(() => ({
  pill: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, backgroundColor: color.card, ...shadow },
}));
