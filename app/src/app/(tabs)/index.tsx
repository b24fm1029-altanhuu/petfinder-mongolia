import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { IconName } from '../../components/icons';
import { ReportRow } from '../../components/pieces';
import { Screen } from '../../components/Screen';
import { Button, Icon, ItemRow, Loading, Note, Photo, Row, SectionTitle, T, TextLink } from '../../components/ui';
import { useInbox } from '../../lib/chats';
import { titleOf } from '../../lib/format';
import { useNotifs } from '../../lib/notifs';
import { listMine } from '../../lib/reports';
import { useStore } from '../../lib/store';
import type { Report } from '../../lib/types';
import { useNearby } from '../../lib/useNearby';
import { color } from '../../theme';

export default function Home() {
  const router = useRouter();
  const { user, pets } = useStore();
  const { list, error, reload } = useNearby();
  const [mine, setMine] = useState<Report[]>([]);
  const loadMine = useCallback(() => listMine().then((r) => setMine(r.filter((x) => !x.closed)), () => {}), []);
  useFocusEffect(useCallback(() => { loadMine(); }, [loadMine]));
  const chats = (useInbox().chats ?? []).filter((c) => c.unread).slice(0, 2);
  const due = useNotifs().filter((n) => n.due).slice(0, 2);
  const near = (list ?? []).filter((r) => r.kind === 'lost' && !r.mine).slice(0, 3);

  return (
    <Screen tab="home" root title={`Сайн уу, ${user?.name ?? ''}`} onRefresh={() => Promise.all([reload(), loadMine()])}>
      {chats.map((c) => <ItemRow key={c.id} on icon="message-circle" title={`${c.name}: шинэ мессеж`} text={c.last} onPress={() => router.push(`/chat/${c.id}`)} />)}
      <View style={{ gap: 12 }}>
        <BigAction icon="search" title="Амьтан маань алга болсон" text="Зар оруулж, бусдаас тусламж авна" onPress={() => router.push('/report?kind=lost')} />
        <BigAction orange icon="hand-heart" title="Би амьтан олсон" text="Эзнийг нь олоход тусална" onPress={() => router.push('/report?kind=found')} />
      </View>

      {mine.map((r) => (
        <View key={r.id} style={s.active}>
          <Pressable accessibilityRole="button" onPress={() => router.push(`/pet/${r.id}`)}>
            <Row>
              <Photo src={r.photo} style={{ width: 56, height: 56, borderRadius: 14 }} />
              <View style={{ flex: 1 }}>
                <T v="bold">{r.kind === 'lost' ? `${titleOf(r)}: хайж байна` : `${titleOf(r)}: эзнийг нь хайж байна`}</T>
                <T v="caption">Таны зар</T>
              </View>
              <Icon name="chevron-right" />
            </Row>
          </Pressable>
          <Button label="Фэйсбүүк, чатаар түгээх" icon="share-2" onPress={() => router.push(`/poster/${r.id}`)} />
        </View>
      ))}

      {due.length || !pets.length ? (
        <View style={{ gap: 12 }}>
          <SectionTitle title="Миний амьтад" />
          {due.map((n) => <ItemRow key={n.id} icon={n.icon} tone="orange" title={n.title} text={n.text} onPress={() => router.navigate(n.to)} />)}
          {pets.length ? null : <ItemRow icon="plus" title="Амьтнаа бүртгэх" text="Вакцины хугацааг нь сануулна" onPress={() => router.push('/pet-form')} />}
        </View>
      ) : null}

      <View style={{ gap: 12 }}>
        <SectionTitle title="Ойролцоо алга болсон" right={<TextLink label="Бүгд" arrow onPress={() => router.navigate('/find')} />} />
        {error ? <Note icon="circle-alert" tone="red" right={<TextLink label="Дахин" onPress={reload} />}>{error}</Note> : null}
        {!list ? (error ? null : <Loading />) : near.length ? near.map((r) => <ReportRow key={r.id} report={r} onPress={() => router.push(`/pet/${r.id}`)} />) : <T v="small">Одоогоор ойролцоо зар алга.</T>}
      </View>
    </Screen>
  );
}

function BigAction({ icon, title, text, orange, onPress }: { icon: IconName; title: string; text: string; orange?: boolean; onPress: () => void }) {
  const tint = orange ? color.text : color.inverse;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => [s.big, { backgroundColor: orange ? color.orange : color.brand }, pressed && { opacity: 0.8 }]}>
      <View style={[s.bigIcon, { backgroundColor: orange ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.14)' }]}><Icon name={icon} size={28} tint={tint} /></View>
      <View style={{ flex: 1, gap: 2 }}>
        <T v="h2" c={tint}>{title}</T>
        <T v="small" c={orange ? color.text : color.onBrand}>{text}</T>
      </View>
      <Icon name="chevron-right" size={24} tint={tint} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  big: { minHeight: 112, flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, borderRadius: 16 },
  bigIcon: { width: 56, height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  active: { padding: 16, gap: 14, borderRadius: 14, borderWidth: 2, borderColor: color.brand, backgroundColor: color.card },
});
