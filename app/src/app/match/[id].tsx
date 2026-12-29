import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ContactSheet, ReportRow } from '../../components/pieces';
import { Screen } from '../../components/Screen';
import { Button, Card, Empty, Icon, Loading, Note, Photo, Row, SectionTitle, Sheet, T, Toggle } from '../../components/ui';
import { titleOf } from '../../lib/format';
import { findMatches, pairKey } from '../../lib/match';
import { getReport, listNearby } from '../../lib/reports';
import { setState, useStore } from '../../lib/store';
import type { Report } from '../../lib/types';
import { color } from '../../theme';

export default function MatchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { rejected, settings } = useStore();
  const [report, setReport] = useState<Report | null>();
  const [others, setOthers] = useState<Report[]>([]);
  const [first, setFirst] = useState('');
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<'' | 'contact' | 'reject'>('');

  useEffect(() => {
    (async () => {
      const mine = await getReport(id);
      if (mine) setOthers(await listNearby({ latitude: mine.latitude, longitude: mine.longitude, radiusKm: 50 }));
      setReport(mine);
    })().catch((e: Error) => { setError(e.message); setReport(null); });
  }, [id]);

  if (!report) return <Screen tab="find" title="Төстэй амьтад">{report === undefined ? <Loading /> : <Empty icon="circle-alert" title="Зар олдсонгүй" text={error || 'Энэ зар устсан байна.'} />}</Screen>;

  const matches = findMatches(report, others, rejected);
  const top = matches.find((m) => m.report.id === first) ?? matches[0];
  const lost = report.kind === 'lost';
  const contact = top?.report;

  return (
    <Screen tab="find" title="Төстэй амьтад">
      {top ? (
        <>
          <View style={s.hero}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Side photo={report.photo} label={report.mine ? 'Таны зураг' : titleOf(report)} />
              <Icon name="arrow-right" tint={color.inverse} />
              <Side photo={top.report.photo} label={lost ? 'Олдсон амьтан' : 'Алга болсон амьтан'} right onPress={() => router.push(`/pet/${top.report.id}`)} />
            </Row>
            <T v="h2" c={color.inverse}>{top.percent >= 85 ? 'Маш төстэй' : top.percent >= 65 ? 'Төстэй' : 'Бага зэрэг төстэй'}</T>
            <T v="small" c={color.onBrand}>Зургийг нь сайтар харьцуулаарай.</T>
          </View>
          <Card>
            <Row style={{ gap: 12 }}>
              <View style={s.ring}><T v="smallBold" c={color.brand}>{top.percent}%</T></View>
              <View style={{ flex: 1 }}>
                <T v="h2">Юугаараа төстэй вэ?</T>
                <T v="caption">{top.sample ? 'Жишээ үнэлгээ' : 'Бичсэн мэдээллээр тооцсон'}</T>
              </View>
            </Row>
            {top.factors.map(([label, n]) => (
              <View key={label} style={{ gap: 8 }}>
                <Row><T v="smallBold" style={{ flex: 1 }}>{label}</T><T v="smallBold" c={color.brand}>{n}%</T></Row>
                <View style={s.track}><View style={[s.fill, { width: `${n}%` }]} /></View>
              </View>
            ))}
            <Button label="Холбогдох" icon="message-circle" onPress={() => setSheet('contact')} />
            <Button label="Энэ биш" icon="x" kind="plain" onPress={() => setSheet('reject')} />
          </Card>
          {matches.length > 1 ? <SectionTitle title="Бусад" /> : null}
          {matches.filter((m) => m !== top).map((m) => <ReportRow key={m.report.id} report={m.report} line={`${m.percent}% төстэй`} onPress={() => setFirst(m.report.id)} />)}
        </>
      ) : (
        <Empty icon="search" title="Одоогоор төстэй зар алга" text="Олдсон амьтдын жагсаалтыг өөрөө бас хараарай.">
          <Button label="Зарууд харах" icon="search" kind="soft" onPress={() => router.dismissTo('/find')} />
        </Empty>
      )}
      <Note icon="bell" right={<Toggle label="Мэдэгдэл" on={settings.match} onChange={(match) => setState((st) => ({ settings: { ...st.settings, match } }))} />}>
        Шинэ төстэй зар гарвал мэдэгдэх
      </Note>
      {report.mine ? <Button label="Зараа харах" icon="eye" kind="soft" onPress={() => router.push(`/pet/${id}`)} /> : null}

      <ContactSheet open={sheet === 'contact'} onClose={() => setSheet('')} who="Холбогдох" />
      <Sheet open={sheet === 'reject'} onClose={() => setSheet('')} title="Энэ амьтан биш үү?">
        <T v="small">Дахин харуулахгүй.</T>
        <Button label="Тийм, биш байна" onPress={() => { if (top) setState((st) => ({ rejected: [...st.rejected, pairKey(id, top.report.id)] })); setSheet(''); }} />
        <Button label="Болих" kind="plain" onPress={() => setSheet('')} />
      </Sheet>
    </Screen>
  );
}

function Side({ photo, label, right, onPress }: { photo: string; label: string; right?: boolean; onPress?: () => void }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityLabel={label} style={{ gap: 12, alignItems: right ? 'flex-end' : 'flex-start' }}>
      <Photo src={photo} style={{ width: 104, height: 104, borderRadius: 24 }} />
      <T v="captionBold" c={color.onBrand}>{label}</T>
    </Pressable>
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: color.brand, borderRadius: 14, padding: 20, gap: 12 },
  ring: { width: 56, height: 56, borderRadius: 28, borderWidth: 4, borderColor: color.green, alignItems: 'center', justifyContent: 'center' },
  track: { height: 8, borderRadius: 4, backgroundColor: color.mint, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: color.green },
});
