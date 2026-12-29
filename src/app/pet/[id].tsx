import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Share, View } from 'react-native';
import { MiniMap, openMaps } from '../../components/Map';
import { ContactSheet, ReportBadge } from '../../components/pieces';
import { Screen } from '../../components/Screen';
import { Button, Card, Chips, Empty, Field, Icon, Input, ItemRow, Loading, Note, Photo, Row, Sheet, T, TextLink, toast } from '../../components/ui';
import { formatDate, formatTime, shortDate, speciesName, subtitleOf, timeAgo, titleOf } from '../../lib/format';
import { getReport, markFound } from '../../lib/reports';
import { addEvent, setState, useStore } from '../../lib/store';
import type { Report } from '../../lib/types';

const TABS = ['Зургууд', 'Байршил', 'Түүх'] as const;

export function shareReport(r: Report) {
  const kind = r.kind === 'lost' ? 'Төөрсөн амьтан' : 'Олдсон амьтан';
  Share.share({ message: `${r.sample ? '[ЖИШЭЭ ЗАР] ' : ''}${kind}: ${titleOf(r)}. ${subtitleOf(r)}. ${r.place}, ${formatDate(r.lastSeenAt)}. ${r.description}\nhttps://www.google.com/maps/search/?api=1&query=${r.latitude},${r.longitude}` })
    .catch(() => toast('Энэ төхөөрөмж дээр хуваалцах боломжгүй байна.'));
}

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const seen = useStore().sightings[id] ?? [];
  const [report, setReport] = useState<Report | null | undefined>();
  const [error, setError] = useState('');
  const [tab, setTab] = useState<(typeof TABS)[number]>('Зургууд');
  const [sheet, setSheet] = useState<'' | 'contact' | 'seen' | 'done'>('');
  const [place, setPlace] = useState('');
  const [busy, setBusy] = useState(false);

  useFocusEffect(useCallback(() => {
    getReport(id).then((r) => { setReport(r); setError(''); }, (e: Error) => { setReport(null); setError(e.message); });
  }, [id]));

  if (!report) {
    return (
      <Screen tab="find" title="Зар">
        {report === undefined ? <Loading /> : <Empty icon="circle-alert" title="Зар олдсонгүй" text={error || 'Энэ зар устсан эсвэл хаагдсан байна.'} />}
      </Screen>
    );
  }

  const lost = report.kind === 'lost';
  const closed = report.status === 'found';
  function addSighting() {
    if (!place.trim()) return toast('Хаана харснаа бичнэ үү.');
    setState((s) => ({ sightings: { ...s.sightings, [id]: [{ place: place.trim(), at: new Date().toISOString() }, ...(s.sightings[id] ?? [])] } }));
    setSheet('');
    setPlace('');
    setTab('Түүх');
    toast('Энэ утсанд тэмдэглэлээ. Эзэнд хараахан илгээгдэхгүй.');
  }
  async function close() {
    setBusy(true);
    try {
      setReport(await markFound(id));
      addEvent({ icon: 'heart', title: `${titleOf(report!)} эзэндээ очлоо`, text: 'Зар хаагдсан', to: `/pet/${id}` });
      toast('Сайхан мэдээ байна! Зарыг хаалаа.');
    } catch (e) {
      toast((e as Error).message);
    }
    setBusy(false);
    setSheet('');
  }

  const location = (
    <Card title={lost ? 'Сүүлд харагдсан' : 'Олдсон газар'} right={<TextLink label="Газрын зураг" arrow onPress={() => openMaps(report)} />}>
      <MiniMap coords={report} kind={report.kind} height={190} />
      <Row style={{ gap: 8 }}><Icon name="map-pin" size={18} /><T v="small" style={{ flex: 1 }}>{[report.place, timeAgo(report.lastSeenAt)].filter(Boolean).join(', ')}</T></Row>
    </Card>
  );

  return (
    <Screen tab="find" title={titleOf(report)} sub={subtitleOf(report)} action={{ icon: 'share-2', label: 'Хуваалцах', onPress: () => shareReport(report) }}>
      <Photo src={report.photo} style={{ width: '100%', aspectRatio: 350 / 300, borderRadius: 24 }} label={titleOf(report)} />
      <Chips options={TABS} value={tab} onChange={setTab} />
      {closed ? <Note icon="heart">Амьтан эзэндээ очсон. Энэ зар хаагдсан.</Note> : null}

      {tab === 'Зургууд' ? (
        <Card title="Тодорхойлолт" right={<ReportBadge center report={report} />}>
          <T c="#5D6963">{report.description || 'Нэмэлт тайлбар бичээгүй байна.'}</T>
          <Row style={{ alignItems: 'flex-start' }}>
            {[['Өнгө', report.color || '—'], ['Хэмжээ', report.size || speciesName[report.species]], ['Огноо', shortDate(report.lastSeenAt)]].map(([k, v]) => (
              <View key={k} style={{ flex: 1, gap: 4 }}><T v="caption">{k}</T><T v="smallBold">{v}</T></View>
            ))}
          </Row>
          {report.condition ? <T v="small">Байдал: {report.condition}</T> : null}
        </Card>
      ) : null}
      {tab === 'Түүх' ? (
        <Card title="Түүх">
          {seen.map((x, i) => <ItemRow key={i} plain icon="eye" title={`Харсан: ${x.place}`} text={`${formatDate(x.at)}, ${formatTime(x.at)} · таны тэмдэглэл`} />)}
          <ItemRow plain icon="map-pin" title={`${lost ? 'Сүүлд харагдсан' : 'Олдсон'}${report.place ? `: ${report.place}` : ''}`} text={`${formatDate(report.lastSeenAt)}, ${formatTime(report.lastSeenAt)}`} />
          {report.foundAt ? <ItemRow plain icon="heart" title="Эзэндээ очсон" text={formatDate(report.foundAt)} /> : null}
        </Card>
      ) : location}

      <Card>
        <Row>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#EEF2ED', alignItems: 'center', justifyContent: 'center' }}><Icon name="user" /></View>
          <View style={{ flex: 1 }}>
            <T v="smallBold">{report.mine ? 'Таны зар' : report.sample ? (lost ? 'Тэмүүлэн' : 'Сарнай') : 'Зар оруулсан хүн'}</T>
            <T v="caption">{report.mine ? 'Энэ утаснаас оруулсан' : report.sample ? `Жишээ ${lost ? 'эзэн' : 'олсон хүн'}` : 'Нэр нь нууцлагдсан'}</T>
          </View>
          <Icon name="shield-check" />
        </Row>
        {report.mine ? (
          closed ? null : (
            <>
              <Button label="Боломжит тохирол харах" icon="sparkles" onPress={() => router.push(`/match/${id}`)} />
              <Button label={lost ? 'Олдсон гэж тэмдэглэх' : 'Эзэн нь олдсон гэж тэмдэглэх'} icon="check" kind="orange" onPress={() => setSheet('done')} />
            </>
          )
        ) : (
          <>
            <Button label={lost ? 'Эзэнтэй холбогдох' : 'Олсон хүнтэй холбогдох'} icon="phone" onPress={() => setSheet('contact')} />
            {lost ? <Button label="Би харсан" icon="eye" kind="soft" onPress={() => setSheet('seen')} /> : <Button label="Тохирох зар харах" icon="sparkles" kind="soft" onPress={() => router.push(`/match/${id}`)} />}
          </>
        )}
        <Button label="Хуваалцах" icon="share-2" kind="plain" onPress={() => shareReport(report)} />
      </Card>
      {report.sample ? <T v="caption">Зохиомол жишээ зар.</T> : null}

      <ContactSheet open={sheet === 'contact'} onClose={() => setSheet('')} who={lost ? 'Эзэнтэй холбогдох' : 'Олсон хүнтэй холбогдох'} />
      <Sheet open={sheet === 'seen'} onClose={() => setSheet('')} title="Хаана харсан бэ?">
        <Field label="Газар"><Input icon="map-pin" value={place} onChangeText={setPlace} placeholder="Жишээ: Зайсангийн автобусны буудал" /></Field>
        <Button label="Тэмдэглэх" icon="check" onPress={addSighting} />
        <Button label="Зурагтай мэдээлэх" icon="camera" kind="soft" onPress={() => { setSheet(''); router.push('/report?kind=found'); }} />
      </Sheet>
      <Sheet open={sheet === 'done'} onClose={() => setSheet('')} title="Амьтан эзэндээ очсон уу?">
        <T v="small">Зар хаагдаж, жагсаалтад харагдахаа болино.</T>
        <Button label="Тийм, зарыг хаах" icon="check" busy={busy} onPress={close} />
        <Button label="Болих" kind="plain" onPress={() => setSheet('')} />
      </Sheet>
    </Screen>
  );
}
