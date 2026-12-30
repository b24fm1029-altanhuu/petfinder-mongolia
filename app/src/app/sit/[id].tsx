import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../../components/Screen';
import { ReportSheet, SitBadge, SitPhoto, sitTitle } from '../../components/sitting';
import { Button, Card, Empty, Failed, Icon, ItemRow, Loading, Note, Photo, Row, Sheet, T, toast } from '../../components/ui';
import { refreshInbox, useInbox } from '../../lib/chats';
import { formatDate, formatTime, speciesName } from '../../lib/format';
import { getSit, modeText, setSitOpen, startSitChat, type Sit } from '../../lib/sits';
import { useTheme } from '../../theme';

const SITTER_TIPS = ['Амьтантай нь эхлээд хүнтэй газар уулзаарай', 'Зан ааш, эм, харшил, вакциныг нь асуугаарай', 'Түлхүүр, хөлс, эмчилгээний зардлыг бичгээр тохироорой', 'Урьдчилж мөнгө бүү шилжүүлээрэй'];

export default function SitScreen() {
  useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const offers = (useInbox().chats ?? []).filter((c) => c.sitId === id);
  const [sit, setSit] = useState<Sit | null>();
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<'' | 'offer' | 'report'>('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => Promise.all([getSit(id).then((r) => { setSit(r); setError(''); }, (e: Error) => setError(e.message)), refreshInbox()]), [id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function act(work: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    try { await work(); } catch (e) { toast((e as Error).message, true); }
    setBusy(false);
  }
  if (!sit) return <Screen title="Амьтан харуулах">{error ? <Failed text={error} onRetry={load} /> : sit === undefined ? <Loading /> : <Empty icon="circle-alert" title="Зар олдсонгүй" text="Хүнээ олсон, эсвэл хаагдсан байж магадгүй." />}</Screen>;

  const live = sit.status === 'open' && !sit.over;
  const facts = [
    ['Эхлэх', `${formatDate(sit.startAt)}, ${formatTime(sit.startAt)}`], ['Дуусах', `${formatDate(sit.endAt)}, ${formatTime(sit.endAt)}`],
    ['Хаана', modeText[sit.mode]], ['Дүүрэг', sit.district], ['Арчилгаа', sit.note],
  ].filter(([, v]) => v);
  const mineChat = sit.mine ? undefined : offers[0];
  return (
    <Screen tab="home" title={sitTitle(sit)} onRefresh={load}>
      {sit.photo ? <Photo src={sit.photo} style={{ width: '100%', aspectRatio: 350 / 260, borderRadius: 20 }} label={sitTitle(sit)} /> : <View style={{ alignItems: 'center' }}><SitPhoto sit={sit} size={140} /></View>}
      {error ? <Note icon="circle-alert" tone="red">{error}</Note> : null}
      {sit.mine ? (
        <Card title={sit.status === 'agreed' ? 'Сонгосон хүн' : 'Санал өгсөн хүмүүс'}>
          {offers.filter((c) => sit.status !== 'agreed' || c.chosen).map((c) => <ItemRow key={c.id} plain icon="user" title={c.name} text={c.last.split('\n')[0]} onPress={() => router.push(`/chat/${c.id}`)} />)}
          {offers.length ? null : <T v="small">{live ? 'Одоогоор санал алга. Хэн нэгэн бичвэл энд гарна.' : 'Санал ирээгүй.'}</T>}
          {live && offers.length ? <T v="caption">Чат дотроос нь «Энэ хүнд харуулах» дарж сонгоно.</T> : null}
        </Card>
      ) : mineChat ? <Button label="Эзэнтэй нь бичилцэх" icon="message-circle" onPress={() => router.push(`/chat/${mineChat.id}`)} />
        : live ? <Button label="Би харж чадна" icon="hand-heart" onPress={() => setSheet('offer')} /> : null}
      <Card title="Мэдээлэл" right={<SitBadge sit={sit} />}>
        {facts.map(([k, v]) => <View key={k} style={{ gap: 2 }}><T v="caption">{k}</T><T>{v}</T></View>)}
      </Card>
      <Note icon="shield-check">PetFinder хэрэглэгчдийг шалгаж баталгаажуулдаггүй. Уулзаж танилцсаны дараа шийдээрэй.</Note>
      {sit.mine ? (
        sit.status === 'open' ? <Button label="Зарыг хаах" icon="x" kind="plain" busy={busy} onPress={() => act(async () => { await setSitOpen(id, false); await load(); toast('Зарыг хаалаа.'); })} />
          : sit.over ? null : <Button label="Дахин хүн хайх" icon="search" kind="soft" busy={busy} onPress={() => act(async () => { await setSitOpen(id, true); await load(); toast('Зар дахин нээгдлээ.'); })} />
      ) : <Button label="Мэдээлэх" icon="flag" kind="plain" onPress={() => setSheet('report')} />}

      <Sheet open={sheet === 'offer'} onClose={() => setSheet('')} title="Харахаасаа өмнө">
        {SITTER_TIPS.map((x) => <Row key={x} style={{ alignItems: 'flex-start' }}><Icon name="circle-check" /><T v="small" style={{ flex: 1 }}>{x}</T></Row>)}
        <Button label={`${speciesName[sit.species]} харахаар бичих`} icon="message-circle" busy={busy} onPress={() => act(async () => { const chat = await startSitChat(id); setSheet(''); router.push(`/chat/${chat}`); })} />
      </Sheet>
      <ReportSheet open={sheet === 'report'} target={{ sit: id }} onClose={() => setSheet('')} onDone={() => { refreshInbox(); router.replace('/sits'); }} />
    </Screen>
  );
}
