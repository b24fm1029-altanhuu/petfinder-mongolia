import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import type { IconName } from '../../components/icons';
import { HomePet, ReportRow } from '../../components/pieces';
import { Screen } from '../../components/Screen';
import { Button, buzz, Icon, ItemRow, Note, Photo, Row, RowBones, SectionTitle, T, Tap, TextLink } from '../../components/ui';
import { useInbox } from '../../lib/chats';
import { SITTING } from '../../lib/config';
import { titleOf } from '../../lib/format';
import { useGate } from '../../lib/guest';
import { useNotifs } from '../../lib/notifs';
import { listMine, listReunited, type Reunited } from '../../lib/reports';
import { useStore } from '../../lib/store';
import type { Report } from '../../lib/types';
import { useNearby } from '../../lib/useNearby';
import { color, themed, useTheme } from '../../theme';

export default function Home() {
  useTheme();
  const router = useRouter();
  const { user, pets } = useStore();
  const { go } = useGate();
  const { list, error, reload } = useNearby();
  const [happy, setHappy] = useState<Reunited[]>([]);
  const [mine, setMine] = useState<Report[]>([]);
  const loadMine = useCallback(() => listMine().then((r) => setMine(r.filter((x) => !x.closed)), () => {}), []);
  useFocusEffect(useCallback(() => {
    loadMine();
    listReunited().then(setHappy, () => {});
  }, [loadMine]));
  const chats = (useInbox().chats ?? []).filter((c) => c.unread).slice(0, 2);
  const due = useNotifs().filter((n) => n.due).slice(0, 2);
  const near = (list ?? []).filter((r) => r.kind === 'lost' && !r.mine).slice(0, 3);

  return (
    <Screen tab="home" root title={user ? `Сайн уу, ${user.name}` : 'PetFinder'} onRefresh={() => Promise.all([reload(), loadMine()])}>
      {Platform.OS === 'web' ? <Note icon="info">Туршилтын хувилбар. Туршиж оруулсан зараа дараа нь устгаарай, бусдад жинхэнэ зар шиг харагдана.</Note> : null}
      {chats.map((c) => <ItemRow key={c.id} on icon="message-circle" title={`${c.name}: шинэ мессеж`} text={c.last} onPress={() => router.push(`/chat/${c.id}`)} />)}
      <View style={{ gap: 12 }}>
        <Tap accessibilityRole="button" accessibilityLabel="Яаралтай тусламж" onPress={() => router.push('/emergency')} style={s.urgent}>
          <Icon name="siren" size={24} tint={color.red} /><View style={{ flex: 1 }}><T v="bold" c={color.red}>Яаралтай тусламж</T><T v="caption">Малын эмч рүү шууд залгах</T></View><Icon name="chevron-right" tint={color.red} />
        </Tap>
        <BigAction icon="search" title="Амьтан маань алга болсон" text="Зар оруулж, бусдаас тусламж авна" onPress={() => router.push('/report?kind=lost')} />
        <BigAction orange icon="hand-heart" title="Би амьтан олсон" text="Эзнийг нь олоход тусална" onPress={() => router.push('/report?kind=found')} />
        <Row style={{ alignItems: 'stretch' }}>
          <Tile icon="stethoscope" label="Малын эмнэлэг" onPress={() => router.push('/vets')} />
          <Tile icon="syringe" label="Вакцины хуваарь" onPress={() => router.push('/vaccines')} />
          <Tile icon="sparkles" label="PET AI" onPress={() => go('/ai', 'ai')} />
        </Row>
        {SITTING ? <ItemRow icon="house" title="Амьтнаа харуулах" text="Түр явахдаа харах хүн олох" onPress={() => go('/sits', 'sit')} /> : null}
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
          {pets.length ? null : <ItemRow icon="plus" title="Амьтнаа бүртгэх" text="Вакцин, жин, хоолыг нь нэг дор" onPress={() => go('/pet-form', 'pets')} />}
        </View>
      ) : null}

      <View style={{ gap: 12 }}>
        <SectionTitle title="Ойролцоо алга болсон" right={<TextLink label="Газрын зураг" arrow onPress={() => router.push('/map')} />} />
        {error ? <Note icon="circle-alert" tone="red" right={<TextLink label="Дахин" onPress={reload} />}>{error}</Note> : null}
        {!list ? (error ? null : <RowBones count={2} />) : near.length ? near.map((r) => <ReportRow key={r.id} report={r} onPress={() => router.push(`/pet/${r.id}`)} />) : <T v="small">Одоогоор ойролцоо алга болсон амьтан алга. Шинэ зар ороход энд гарна.</T>}
      </View>

      {happy.length ? (
        <View style={{ gap: 12 }}>
          <SectionTitle title="Гэртээ харьсан" right={<TextLink label="Бүгд" arrow onPress={() => router.push('/home-again')} />} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
            {happy.slice(0, 8).map((p) => <View key={p.id} style={{ width: 150 }}><HomePet pet={p} /></View>)}
          </ScrollView>
        </View>
      ) : null}
    </Screen>
  );
}

function Tile({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return <Tap accessibilityRole="button" accessibilityLabel={label} onPress={onPress} pressedStyle={{ borderColor: color.accent }} style={s.tile}><Icon name={icon} size={26} /><T v="captionBold" style={{ textAlign: 'center' }}>{label}</T></Tap>;
}

function BigAction({ icon, title, text, orange, onPress }: { icon: IconName; title: string; text: string; orange?: boolean; onPress: () => void }) {
  const tint = orange ? color.onOrange : color.inverse;
  return (
    <Tap accessibilityRole="button" accessibilityLabel={title} onPress={() => { buzz(); onPress(); }} style={[s.big, { backgroundColor: orange ? color.orange : color.brand }]}>
      <View style={[s.bigIcon, { backgroundColor: orange ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.14)' }]}><Icon name={icon} size={28} tint={tint} /></View>
      <View style={{ flex: 1, gap: 2 }}>
        <T v="h2" c={tint}>{title}</T>
        <T v="small" c={orange ? color.onOrange : color.onBrand}>{text}</T>
      </View>
      <Icon name="chevron-right" size={24} tint={tint} />
    </Tap>
  );
}

const s = themed(() => ({
  big: { minHeight: 112, flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, borderRadius: 16 },
  bigIcon: { width: 56, height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  urgent: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 14, backgroundColor: color.redSoft },
  tile: { flex: 1, minHeight: 92, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  active: { padding: 16, gap: 14, borderRadius: 14, borderWidth: 2, borderColor: color.accent, backgroundColor: color.card },
}));
