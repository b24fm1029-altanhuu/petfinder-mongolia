import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '../../components/Screen';
import { Button, Card, Empty, Failed, Input, Loading, Photo, Row, T, toast } from '../../components/ui';
import { getCase, listCaseMessages, sendCaseMessage, type CaseMessage } from '../../lib/cases';
import { formatDate, formatTime } from '../../lib/format';
import { myId } from '../../lib/session';
import { color, themed, useTheme } from '../../theme';

export default function CaseScreen() {
  useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bottom } = useSafeAreaInsets();
  const [item, setItem] = useState<Awaited<ReturnType<typeof getCase>>>();
  const [messages, setMessages] = useState<CaseMessage[]>([]);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const poll = useCallback(() => listCaseMessages(id).then((m) => { setMessages(m); setError(''); }, (e: Error) => setError(e.message)), [id]);
  const load = useCallback(() => getCase(id).then((c) => { setItem(c); return poll(); }, (e: Error) => setError(e.message)), [id, poll]);
  useFocusEffect(useCallback(() => {
    load();
    const timer = setInterval(() => { if (AppState.currentState === 'active') poll(); }, 5000);
    return () => clearInterval(timer);
  }, [load, poll]));

  async function send() {
    if (!text.trim() || busy) return;
    setBusy(true);
    try { await sendCaseMessage(id, text.trim()); setText(''); await poll(); } catch (e) { toast((e as Error).message, true); }
    setBusy(false);
  }
  if (!item) return <Screen title="Эмчийн зөвлөгөө">{error ? <Failed text={error} onRetry={load} /> : item === undefined ? <Loading /> : <Empty icon="circle-alert" title="Олдсонгүй" text="Устсан байж магадгүй." />}</Screen>;
  const asked = item.owner === myId();
  return (
    <Screen title={asked ? 'Эмчийн зөвлөгөө' : 'Ирсэн асуулт'} footer={(
      <Row style={[s.footer, { paddingBottom: Math.max(bottom, 12) }]}>
        <View style={{ flex: 1 }}><Input value={text} onChangeText={setText} maxLength={1000} placeholder="Мессеж бичих" onSubmitEditing={send} /></View>
        <Button label="Илгээх" busy={busy} disabled={!text.trim()} onPress={send} />
      </Row>
    )}>
      <Card>
        <T v="caption">{formatDate(item.created_at)}, {formatTime(item.created_at)}</T>
        <T selectable>{item.body}</T>
        {item.photo ? <Photo src={item.photo} style={{ width: '100%', aspectRatio: 1.2, borderRadius: 12 }} label="Илгээсэн зураг" /> : null}
      </Card>
      {error ? <T v="small" c={color.red}>{error}</T> : null}
      {messages.map((m) => <View key={m.id} style={[s.bubble, m.mine ? s.mine : s.theirs]}><T c={m.mine ? color.inverse : color.text} selectable>{m.body}</T><T v="caption" c={m.mine ? color.onBrand : color.muted}>{formatTime(m.at)}</T></View>)}
      {asked && !messages.some((m) => !m.mine) ? <T v="small">Эмч хараахан хариулаагүй байна. Бие нь муудвал хүлээхгүй залгаарай.</T> : null}
    </Screen>
  );
}

const s = themed(() => ({
  footer: { gap: 8, paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1, borderColor: color.line, backgroundColor: color.card },
  bubble: { maxWidth: '84%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, gap: 2 },
  mine: { alignSelf: 'flex-end', backgroundColor: color.brand },
  theirs: { alignSelf: 'flex-start', backgroundColor: color.card, borderWidth: 1, borderColor: color.line },
}));
