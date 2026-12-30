import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { PetMap } from '../../components/PetMap';
import { ReportBadge } from '../../components/pieces';
import { Screen, useBack } from '../../components/Screen';
import { Bone, Button, Card, Chips, Empty, Failed, Field, Input, ItemRow, Note, Photo, Row, RowBones, Sheet, T, TextLink, toast, Toggle } from '../../components/ui';
import { startChat } from '../../lib/chats';
import { formatDate, formatTime, hoursAgo, timeAgo, titleOf } from '../../lib/format';
import { openMaps } from '../../lib/geo';
import { useGate } from '../../lib/guest';
import { addSighting, closeReport, deleteReport, getReport, listSightings } from '../../lib/reports';
import { setState } from '../../lib/store';
import type { Report, Sighting } from '../../lib/types';
import { useTheme } from '../../theme';

const WHEN = [['0', 'Дөнгөж сая'], ['1', '1 цагийн өмнө'], ['4', 'Хэдэн цагийн өмнө'], ['24', 'Өчигдөр']] as const;

export default function Detail() {
  useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const goBack = useBack();
  const { ask, signedIn } = useGate();
  const [report, setReport] = useState<Report | null>();
  const [seen, setSeen] = useState<Sighting[]>([]);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<'' | 'seen' | 'done' | 'delete'>('');
  const [place, setPlace] = useState('');
  const [note, setNote] = useState('');
  const [when, setWhen] = useState<(typeof WHEN)[number][0]>('0');
  const [share, setShare] = useState(true);
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    try {
      const [r, list] = await Promise.all([getReport(id), listSightings(id)]);
      setReport(r);
      setSeen(list);
      setError('');
      // Эзэн нь харсан мэдээг энд уншсан тул мэдэгдэл дээр дахин шинэ гэж харуулахгүй.
      const ids = list.filter((x) => !x.mine).map((x) => `s-${x.id}`);
      if (r?.mine && ids.length) setState((s) => ({ readNotifs: [...new Set([...ids, ...s.readNotifs])].slice(0, 100) }));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);
  useFocusEffect(useCallback(() => { load(); }, [load, signedIn]));

  if (!report) {
    return (
      <Screen tab="find" title="Зар">
        {error ? <Failed text={error} onRetry={load} /> : report === undefined ? <><Bone style={{ width: '100%', aspectRatio: 350 / 290, borderRadius: 20 }} /><RowBones count={2} size={56} /></> : <Empty icon="circle-alert" title="Зар олдсонгүй" text="Хаагдсан эсвэл устсан байна." />}
      </Screen>
    );
  }

  const { closed, mine } = report;
  const lost = report.kind === 'lost';
  const facts = [
    [lost ? 'Сүүлд харагдсан' : 'Олдсон газар', report.place],
    ['Хэзээ', `${timeAgo(report.lastSeenAt)} (${formatDate(report.lastSeenAt)}, ${formatTime(report.lastSeenAt)})`.replace(/^./, (c) => c.toUpperCase())],
    ['Үүлдэр', report.name ? report.breed : ''],
    ['Өнгө', report.color],
    ['Хэмжээ', report.size],
    ['Байдал', report.condition],
    ['Онцгой шинж', report.description],
  ].filter(([, v]) => v);

  /** Нэг үйлдлийг давхар дарахаас сэргийлж, алдааг нь харуулна. */
  async function act(name: string, work: () => Promise<unknown>) {
    if (busy) return;
    setBusy(name);
    try {
      await work();
    } catch (e) {
      toast((e as Error).message, true);
    }
    setBusy('');
  }
  const chat = (sighting?: string) => ask('write') && act(sighting ?? 'chat', async () => router.push(`/chat/${await startChat(id, sighting)}`));
  const spread = () => router.push(`/poster/${id}`);
  function saveSighting() {
    if (!place.trim()) return setBad(true);
    act('seen', async () => {
      await addSighting(id, place.trim(), note.trim(), hoursAgo(Number(when)));
      setSheet('');
      setPlace('');
      setNote('');
      toast(mine ? 'Мэдээ нэмэгдлээ.' : 'Баярлалаа! Эзэнд нь илгээлээ.');
      await load();
    });
  }
  const close = () => act('done', async () => {
    await closeReport(id, share);
    setSheet('');
    router.replace(`/reunited/${id}`);
  });
  const remove = () => act('delete', async () => {
    await deleteReport(report);
    setSheet('');
    toast('Зарыг устгалаа.');
    goBack();
  });

  return (
    <Screen tab="find" title={titleOf(report)} onRefresh={load}>
      <Photo src={report.photo} style={{ width: '100%', aspectRatio: 350 / 290, borderRadius: 20 }} label={titleOf(report)} />
      {closed ? <Note icon="heart">Эзэндээ очсон. Зар хаагдсан.</Note> : null}
      {error ? <Note icon="circle-alert" tone="red">{error}</Note> : null}

      {closed ? null : mine ? (
        <View style={{ gap: 12 }}>
          <Button label="Зарыг түгээх" icon="share-2" onPress={spread} />
          <Row>
            {lost ? <Button label="Мэдээ нэмэх" kind="soft" onPress={() => setSheet('seen')} style={{ flex: 1 }} /> : null}
            <Button label={lost ? 'Олдлоо' : 'Эзэн нь олдлоо'} icon="check" kind="orange" onPress={() => setSheet('done')} style={{ flex: 1 }} />
          </Row>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {lost ? <Button label="Би энэ амьтныг харсан" icon="eye" onPress={() => { if (ask('seen')) setSheet('seen'); }} /> : null}
          <Button label={lost ? 'Эзэнд нь бичих' : 'Олсон хүнд бичих'} icon="message-circle" kind={lost ? 'soft' : 'primary'} busy={busy === 'chat'} onPress={() => chat()} />
          <Button label="Зарыг түгээх" icon="share-2" kind="plain" onPress={spread} />
        </View>
      )}

      {seen.length || (mine && lost && !closed) ? (
        <Card title={mine ? 'Харсан гэсэн мэдээ' : 'Таны илгээсэн мэдээ'}>
          {seen.map((x) => (
            <View key={x.id} style={{ gap: 8 }}>
              <ItemRow plain icon="eye" title={x.place} text={[`${formatDate(x.at)}, ${formatTime(x.at)}`, x.note].filter(Boolean).join('. ')} />
              {mine && !x.mine ? <Button label="Харсан хүнд бичих" icon="message-circle" kind="soft" busy={busy === x.id} onPress={() => chat(x.id)} /> : null}
            </View>
          ))}
          {seen.length ? null : <T v="small">Одоогоор мэдээ алга. Хэн нэгэн харсан бол энд гарч ирнэ.</T>}
        </Card>
      ) : null}

      <Card title="Мэдээлэл" right={<ReportBadge center report={report} />}>
        {facts.map(([k, v]) => <View key={k} style={{ gap: 2 }}><T v="caption">{k}</T><T>{v}</T></View>)}
      </Card>
      <Card title="Газрын зураг" right={report.approx ? null : <TextLink label="Замаа олох" arrow onPress={() => openMaps(report)} />}>
        <PetMap still center={report} spanKm={report.approx ? 9 : 1.6} circleKm={report.approx ? 2.5 : 0.15} style={{ height: 180, borderRadius: 12 }} />
        {!signedIn ? <T v="caption">Ойролцоо газрыг нь харуулав. Нэвтэрвэл арай нарийн харагдана.</T> : report.approx ? <T v="caption">Яг газрыг нь заагаагүй. Зөвхөн дүүргээр харуулав.</T> : null}
      </Card>
      {closed ? null : <Button label="Төстэй зар харах" icon="search" kind="plain" onPress={() => router.push(`/match/${id}`)} />}
      {mine ? <Button label="Зарыг устгах" icon="trash-2" kind="plain" onPress={() => setSheet('delete')} /> : null}

      <Sheet open={sheet === 'seen'} onClose={() => setSheet('')} title={mine ? 'Хаана харагдсан бэ?' : 'Хаана харсан бэ?'}>
        <Field label="Газар" error={bad ? 'Газраа бичнэ үү.' : ''}><Input icon="map-pin" bad={bad} maxLength={120} value={place} onChangeText={(t) => { setPlace(t); setBad(false); }} placeholder="Зайсангийн автобусны буудал" /></Field>
        <Field label="Хэзээ"><Chips options={WHEN} value={when} onChange={setWhen} /></Field>
        <Field label="Тэмдэглэл" optional><Input maxLength={300} value={note} onChangeText={setNote} placeholder="Зүүн тийш гүйсэн" /></Field>
        <Button label={mine ? 'Хадгалах' : 'Эзэнд нь илгээх'} icon="check" busy={busy === 'seen'} onPress={saveSighting} />
        {mine ? null : <T v="caption">Зөвхөн зарын эзэн харна.</T>}
      </Sheet>
      <Sheet open={sheet === 'done'} onClose={() => setSheet('')} title={lost ? 'Амьтан тань олдсон уу?' : 'Эзэн нь олдсон уу?'}>
        <T v="small">Зар хаагдаж, жагсаалтаас алга болно.</T>
        <Row><T style={{ flex: 1 }}>Нэр, зургийг нь «Гэртээ харьсан» дотор харуулах</T><Toggle label="Гэртээ харьсан дотор харуулах" on={share} onChange={setShare} /></Row>
        <Button label="Тийм, зарыг хаах" icon="check" busy={busy === 'done'} onPress={close} />
        <Button label="Үгүй" kind="plain" onPress={() => setSheet('')} />
      </Sheet>
      <Sheet open={sheet === 'delete'} onClose={() => setSheet('')} title="Зарыг устгах уу?">
        <T v="small">Зураг, ирсэн мэдээ, чат нь хамт устана. Буцаах боломжгүй.</T>
        <Button label="Устгах" icon="trash-2" busy={busy === 'delete'} onPress={remove} />
        <Button label="Болих" kind="plain" onPress={() => setSheet('')} />
      </Sheet>
    </Screen>
  );
}
