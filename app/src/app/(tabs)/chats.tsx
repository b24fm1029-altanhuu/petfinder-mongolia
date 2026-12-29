import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Screen } from '../../components/Screen';
import { Button, Empty, Failed, Loading, Note, Photo, Row, T } from '../../components/ui';
import { refreshInbox, useInbox, type ChatInfo } from '../../lib/chats';
import { timeAgo } from '../../lib/format';
import { color } from '../../theme';

export default function Chats() {
  const router = useRouter();
  const { chats, error } = useInbox();
  useFocusEffect(useCallback(() => { refreshInbox(); }, []));
  return (
    <Screen tab="chats" root title="Чат" onRefresh={refreshInbox}>
      {!chats ? (error ? <Failed text={error} onRetry={refreshInbox} /> : <Loading />) : (
        <>
          {error ? <Note icon="circle-alert" tone="red">{error}</Note> : null}
          {chats.map((c) => <ChatRow key={c.id} chat={c} onPress={() => router.push(`/chat/${c.id}`)} />)}
          {chats.length ? null : (
            <Empty icon="message-circle" title="Чат алга" text="Зар дээрээс «Эзэнд нь бичих» дарахад чат энд гарч ирнэ.">
              <Button label="Зарууд харах" icon="search" kind="soft" onPress={() => router.navigate('/find')} />
            </Empty>
          )}
        </>
      )}
    </Screen>
  );
}

function ChatRow({ chat, onPress }: { chat: ChatInfo; onPress: () => void }) {
  const fresh = chat.unread > 0;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${chat.name}${fresh ? `, ${chat.unread} шинэ мессеж` : ''}`} onPress={onPress}
      style={({ pressed }) => [s.row, (pressed || fresh) && { borderColor: color.brand }]}>
      <Photo src={chat.photo} style={{ width: 60, height: 60, borderRadius: 14 }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Row style={{ gap: 8 }}><T v="bold" numberOfLines={1} style={{ flex: 1 }}>{chat.name}</T><T v="caption">{timeAgo(chat.lastAt)}</T></Row>
        <T v="caption" numberOfLines={1}>{chat.about}{chat.closed ? ' · зар хаагдсан' : ''}</T>
        <Row style={{ gap: 8 }}>
          <T v={fresh ? 'smallBold' : 'small'} numberOfLines={1} style={{ flex: 1 }}>{chat.lastMine ? 'Та: ' : ''}{chat.last}</T>
          {fresh ? <View style={s.count}><T v="captionBold" c={color.inverse}>{chat.unread > 99 ? '99+' : chat.unread}</T></View> : null}
        </Row>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 14, alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  count: { minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 7, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center' },
});
