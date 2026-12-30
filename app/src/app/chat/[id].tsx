import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { AppState, Pressable, TextInput, View, type ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '../../components/Screen';
import { ReportSheet, SitPhoto } from '../../components/sitting';
import { Button, Empty, Failed, Icon, Loading, Note, Row, Sheet, T, toast } from '../../components/ui';
import { getChat, listMessages, markRead, sendMessage, setBlocked, type ChatInfo, type ChatMessage } from '../../lib/chats';
import { SITTING } from '../../lib/config';
import { dayKey, formatTime, shortDate } from '../../lib/format';
import { color, font, themed, useTheme } from '../../theme';

type Pending = { key: string; body: string; failed: boolean };

export default function ChatScreen() {
  useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [chat, setChat] = useState<ChatInfo | null>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<Pending[]>([]);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [sheet, setSheet] = useState(false);
  const [reporting, setReporting] = useState(false);
  const last = useRef(0);
  const busy = useRef(false);

  const add = useCallback((rows: ChatMessage[]) => {
    if (!rows.length) return;
    setMessages((old) => {
      const known = new Set(old.map((m) => m.id));
      return [...old, ...rows.filter((m) => !known.has(m.id))].sort((a, b) => a.id - b.id);
    });
  }, []);

  /** Шинэ мессежийг авна. Чат нээлттэй үед 3 секунд тутам дуудагдана. */
  const poll = useCallback(async (first = false) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const [rows, info] = await Promise.all([listMessages(id, last.current), first || Math.random() < 0.2 ? getChat(id) : undefined]);
      if (info !== undefined) setChat(info);
      last.current = Math.max(last.current, rows.at(-1)?.id ?? 0);
      add(rows);
      setError('');
      if (rows.some((m) => !m.mine)) markRead(id).catch(() => {});
    } catch (e) {
      setError((e as Error).message);
    }
    busy.current = false;
  }, [id, add]);

  useFocusEffect(useCallback(() => {
    poll(true);
    const timer = setInterval(() => { if (AppState.currentState === 'active') poll(); }, 3000);
    return () => clearInterval(timer);
  }, [poll]));
  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(t);
  }, [messages.length, pending.length]);

  async function deliver(item: Pending) {
    try {
      const sent = await sendMessage(id, item.body);
      add([sent]);
      setPending((p) => p.filter((x) => x.key !== item.key));
    } catch (e) {
      setPending((p) => p.map((x) => (x.key === item.key ? { ...x, failed: true } : x)));
      toast((e as Error).message, true);
    }
  }
  function send() {
    const body = text.trim();
    if (!body) return;
    const item = { key: `${Date.now()}-${Math.random()}`, body, failed: false };
    setText('');
    setPending((p) => [...p, item]);
    deliver(item);
  }
  function retry(item: Pending) {
    setPending((p) => p.map((x) => (x.key === item.key ? { ...x, failed: false } : x)));
    deliver(item);
  }
  async function block() {
    const value = !chat!.iBlocked;
    try {
      await setBlocked(id, value);
      setChat(await getChat(id));
      toast(value ? 'Хаалаа. Энэ хүн танд бичиж чадахгүй.' : 'Нээлээ. Дахин бичилцэж болно.');
    } catch (e) {
      toast((e as Error).message, true);
    }
    setSheet(false);
  }

  if (!chat) {
    return (
      <Screen title="Чат">
        {error ? <Failed text={error} onRetry={() => poll(true)} /> : chat === undefined ? <Loading /> : <Empty icon="message-circle" title="Чат олдсонгүй" text="Зар нь устсан байж магадгүй." />}
      </Screen>
    );
  }

  const composer = chat.blocked ? (
    <View style={[s.footer, { paddingBottom: Math.max(bottom, 16) }]}>
      <T v="small" style={{ textAlign: 'center' }}>{chat.iBlocked ? 'Та энэ хүнийг хаасан.' : 'Энэ хүнтэй бичилцэх боломжгүй.'}</T>
      {chat.iBlocked ? <Button label="Буцааж нээх" kind="soft" onPress={block} /> : null}
    </View>
  ) : (
    <View style={[s.footer, { paddingBottom: Math.max(bottom, 12) }]}>
      <Row style={{ gap: 8, alignItems: 'flex-end' }}>
        <TextInput value={text} onChangeText={setText} multiline maxLength={1000} placeholder="Мессеж бичих" placeholderTextColor={color.muted} accessibilityLabel="Мессеж" style={s.input} />
        <Pressable accessibilityRole="button" accessibilityLabel="Илгээх" accessibilityState={{ disabled: !text.trim() }} disabled={!text.trim()} onPress={send} style={[s.send, !text.trim() && { opacity: 0.4 }]}>
          <Icon name="send" tint={color.inverse} />
        </Pressable>
      </Row>
    </View>
  );

  return (
    <Screen title={chat.name} scrollRef={scroll} footer={composer} action={{ icon: 'shield-check', label: 'Аюулгүй байдал', onPress: () => setSheet(true) }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Зар харах: ${chat.about}`} onPress={() => router.push(chat.sitId ? `/sit/${chat.sitId}` : `/pet/${chat.reportId}`)} style={s.about}>
        <SitPhoto sit={chat} size={48} />
        <View style={{ flex: 1 }}>
          <T v="bold" numberOfLines={1}>{chat.about}</T>
          <T v="caption">{chat.kind === 'sit' ? (chat.chosen ? (chat.owner ? 'Энэ хүнийг сонгосон' : 'Таныг сонгосон') : chat.closed ? 'Зар нээлттэй биш' : 'Харуулах хүн хайж байна') : chat.closed ? 'Зар хаагдсан' : chat.kind === 'lost' ? 'Алга болсон' : 'Эзнийг нь хайж байна'}{chat.owner ? ' · Таны зар' : ''}</T>
        </View>
        <Icon name="chevron-right" tint={color.muted} />
      </Pressable>
      {chat.kind === 'sit' && chat.owner && !chat.closed && !chat.blocked && messages.some((m) => !m.mine) ? <Button label="Энэ хүнд харуулах" icon="check" kind="soft" onPress={() => router.push(`/sit-agree/${id}`)} /> : null}
      {messages.length || pending.length ? null : (
        <T v="small" style={{ textAlign: 'center' }}>Эхний мессежээ бичээрэй. {chat.kind === 'sit' && !chat.owner ? 'Өөрийгөө танилцуулж, туршлагаа хэлээрэй.' : 'Утасны дугаар харагдахгүй.'}</T>
      )}
      <View style={{ gap: 8 }}>
        {messages.map((m, i) => {
          const day = dayKey(new Date(m.at));
          const prev = messages[i - 1];
          return (
            <View key={m.id} style={{ gap: 8 }}>
              {!prev || dayKey(new Date(prev.at)) !== day ? <T v="caption" style={{ textAlign: 'center', marginTop: 8 }}>{day === dayKey() ? 'Өнөөдөр' : shortDate(m.at)}</T> : null}
              <Bubble mine={m.mine} body={m.body} foot={formatTime(m.at)} />
            </View>
          );
        })}
        {pending.map((p) => (
          <Pressable key={p.key} disabled={!p.failed} accessibilityRole={p.failed ? 'button' : undefined} onPress={() => retry(p)}>
            <Bubble mine body={p.body} foot={p.failed ? 'Илгээгдсэнгүй. Дарж дахин илгээнэ' : 'Илгээж байна…'} failed={p.failed} />
          </Pressable>
        ))}
      </View>
      {error ? <Note icon="circle-alert" tone="red">{error}</Note> : null}
      <Sheet open={sheet} onClose={() => setSheet(false)} title="Аюулгүй байдал">
        <T v="small">Урьдчилж мөнгө бүү шилжүүлээрэй. Уулзахдаа хүнтэй газар сонгоорой.</T>
        <Button label={chat.iBlocked ? 'Буцааж нээх' : `${chat.name}: хаах`} icon="x" kind="soft" onPress={block} />
        <T v="caption">Хаасан хүн танд бичиж чадахгүй.</T>
        {SITTING ? <Button label="Мэдээлэх" icon="flag" kind="plain" onPress={() => { setSheet(false); setReporting(true); }} /> : null}
      </Sheet>
      <ReportSheet open={reporting} target={{ chat: id }} onClose={() => setReporting(false)} onDone={() => poll(true)} />
    </Screen>
  );
}

function Bubble({ mine, body, foot, failed }: { mine: boolean; body: string; foot: string; failed?: boolean }) {
  return (
    <View style={[s.bubble, mine ? s.mine : s.theirs]}>
      <T c={mine ? color.inverse : color.text} selectable>{body}</T>
      <T v="caption" c={failed ? '#F3C9C4' : mine ? color.onBrand : color.muted} style={{ alignSelf: 'flex-end' }}>{foot}</T>
    </View>
  );
}

const s = themed(() => ({
  about: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 12, backgroundColor: color.mint },
  bubble: { maxWidth: '82%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, gap: 2 },
  mine: { alignSelf: 'flex-end', backgroundColor: color.brand, borderBottomRightRadius: 4 },
  theirs: { alignSelf: 'flex-start', backgroundColor: color.card, borderWidth: 1, borderColor: color.line, borderBottomLeftRadius: 4 },
  footer: { paddingHorizontal: 16, paddingTop: 10, gap: 8, borderTopWidth: 1, borderColor: color.line, backgroundColor: color.card },
  input: { flex: 1, minHeight: 48, maxHeight: 130, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, borderRadius: 24, borderWidth: 1, borderColor: color.line, backgroundColor: color.page, fontFamily: font.regular, fontSize: 17, color: color.text },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center' },
}));
