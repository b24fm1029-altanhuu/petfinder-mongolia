import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { MiniMap } from '../../components/Map';
import { ReportBadge } from '../../components/pieces';
import { Screen } from '../../components/Screen';
import { Button, Card, Chips, Empty, Field, Input, ItemRow, Loading, Note, Photo, Row, Sheet, T, toast } from '../../components/ui';
import { formatDate, formatTime, hoursAgo, timeAgo, titleOf } from '../../lib/format';
import { getReport, markFound } from '../../lib/reports';
import { addEvent, setState, useStore } from '../../lib/store';
import type { Report } from '../../lib/types';

const WHEN = [['0', 'Дөнгөж сая'], ['1', '1 цагийн өмнө'], ['4', 'Хэдэн цагийн өмнө'], ['24', 'Өчигдөр']] as const;

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const seen = useStore().sightings[id] ?? [];
  const [report, setReport] = useState<Report | null | undefined>();
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<'' | 'seen' | 'done'>('');
  const [place, setPlace] = useState('');
  const [note, setNote] = useState('');
  const [when, setWhen] = useState<(typeof WHEN)[number][0]>('0');
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);

  useFocusEffect(useCallback(() => {
    getReport(id).then((r) => { setReport(r); setError(''); }, (e: Error) => { setReport(null); setError(e.message); });
  }, [id]));

  if (!report) {
    return <Screen tab="find" title="Зар">{report === undefined ? <Loading /> : <Empty icon="circle-alert" title="Зар олдсонгүй" text={error || 'Устсан байж магадгүй.'} />}</Screen>;
  }

  const lost = report.kind === 'lost';
  const closed = report.status === 'found';
  const facts = [
    [lost ? 'Сүүлд харагдсан' : 'Олдсон газар', report.place],
    ['Хэзээ', `${timeAgo(report.lastSeenAt)} (${formatDate(report.lastSeenAt)}, ${formatTime(report.lastSeenAt)})`.replace(/^./, (c) => c.toUpperCase())],
    ['Үүлдэр', report.name ? report.breed : ''],
    ['Өнгө', report.color],
    ['Хэмжээ', report.size],
    ['Байдал', report.condition],
    ['Онцгой шинж', report.description],
  ].filter(([, v]) => v);

  function addSighting() {
    if (!place.trim()) return setBad(true);
    const row = { place: place.trim(), note: note.trim(), at: hoursAgo(Number(when)) };
    setState((s) => ({ sightings: { ...s.sightings, [id]: [row, ...(s.sightings[id] ?? [])].sort((a, b) => b.at.localeCompare(a.at)) } }));
    setSheet('');
    setPlace('');
    setNote('');
    toast(report!.mine ? 'Мэдээ нэмэгдлээ.' : 'Энэ утсанд тэмдэглэлээ.');
  }
  async function close() {
    setBusy(true);
    try {
      setReport(await markFound(id));
      addEvent({ icon: 'heart', title: `${titleOf(report!)} гэртээ харилаа`, text: 'Зар хаагдсан', to: `/pet/${id}` });
      toast('Сайхан мэдээ байна! Зарыг хаалаа.');
    } catch (e) {
      toast((e as Error).message);
    }
    setBusy(false);
    setSheet('');
  }
  const share = () => router.push(`/poster/${id}`);

  return (
    <Screen tab="find" title={titleOf(report)} sample={report.sample}>
      <Photo src={report.photo} style={{ width: '100%', aspectRatio: 350 / 290, borderRadius: 20 }} label={titleOf(report)} />
      {closed ? <Note icon="heart">Эзэндээ очсон. Зар хаагдсан.</Note> : null}

      {closed ? null : report.mine ? (
        <View style={{ gap: 12 }}>
          <Button label="Зарыг түгээх" icon="share-2" onPress={share} />
          <Row>
            {lost ? <Button label="Мэдээ нэмэх" kind="soft" onPress={() => setSheet('seen')} style={{ flex: 1 }} /> : null}
            <Button label={lost ? 'Олдлоо' : 'Эзэн нь олдлоо'} icon="check" kind="orange" onPress={() => setSheet('done')} style={{ flex: 1 }} />
          </Row>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {lost ? <Button label="Би энэ амьтныг харсан" icon="eye" onPress={() => setSheet('seen')} /> : null}
          <Button label="Зарыг түгээх" icon="share-2" kind={lost ? 'soft' : 'primary'} onPress={share} />
        </View>
      )}

      {seen.length ? (
        <Card title="Харсан гэсэн мэдээ">
          {seen.map((x, i) => <ItemRow key={i} plain icon="eye" title={x.place} text={[`${formatDate(x.at)}, ${formatTime(x.at)}`, x.note].filter(Boolean).join('. ')} />)}
        </Card>
      ) : null}

      <Card title="Мэдээлэл" right={<ReportBadge center report={report} />}>
        {facts.map(([k, v]) => <View key={k} style={{ gap: 2 }}><T v="caption">{k}</T><T>{v}</T></View>)}
      </Card>

      <Card title="Газрын зураг">
        <MiniMap coords={report} kind={report.kind} height={190} />
        <T v="caption">{report.approx ? 'Ойролцоо байршил: зөвхөн дүүргийг нь сонгосон.' : 'Дарвал Google Maps нээгдэнэ.'}</T>
      </Card>
      {closed ? null : <Button label="Төстэй зар харах" icon="search" kind="plain" onPress={() => router.push(`/match/${id}`)} />}

      <Sheet open={sheet === 'seen'} onClose={() => setSheet('')} title={report.mine ? 'Хаана харагдсан бэ?' : 'Хаана харсан бэ?'}>
        <Field label="Газар" error={bad ? 'Газраа бичнэ үү.' : ''}><Input icon="map-pin" bad={bad} value={place} onChangeText={(t) => { setPlace(t); setBad(false); }} placeholder="Зайсангийн автобусны буудал" /></Field>
        <Field label="Хэзээ"><Chips options={WHEN} value={when} onChange={setWhen} /></Field>
        <Field label="Тэмдэглэл" optional><Input value={note} onChangeText={setNote} placeholder="Зүүн тийш гүйсэн" /></Field>
        <Button label="Хадгалах" icon="check" onPress={addSighting} />
        {report.mine ? null : <T v="caption">Зөвхөн энэ утсанд хадгална. Эзэнд хараахан очихгүй.</T>}
      </Sheet>
      <Sheet open={sheet === 'done'} onClose={() => setSheet('')} title={lost ? 'Амьтан тань олдсон уу?' : 'Эзэн нь олдсон уу?'}>
        <T v="small">Зар хаагдаж, жагсаалтаас алга болно.</T>
        <Button label="Тийм, зарыг хаах" icon="check" busy={busy} onPress={close} />
        <Button label="Үгүй" kind="plain" onPress={() => setSheet('')} />
      </Sheet>
    </Screen>
  );
}
