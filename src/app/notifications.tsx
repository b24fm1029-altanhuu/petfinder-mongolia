import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, Empty, IconBox, ItemRow, SectionTitle, T } from '../components/ui';
import { useNotifs } from '../lib/notifs';
import { setState } from '../lib/store';
import { color } from '../theme';

export default function Notifications() {
  const router = useRouter();
  const list = useNotifs();
  const fresh = list.filter((n) => n.isNew);
  const old = list.filter((n) => !n.isNew);
  const read = (ids: string[]) => setState((s) => ({ readNotifs: [...new Set([...ids, ...s.readNotifs])].slice(0, 100) }));
  const open = (id: string, to: string) => { read([id]); router.push(to); };
  return (
    <Screen title="Мэдэгдэл" sub={fresh.length ? `${fresh.length} шинэ мэдэгдэл` : 'Шинэ мэдэгдэл алга'} action={{ icon: 'settings', label: 'Тохиргоо', onPress: () => router.push('/settings') }}>
      {fresh.length ? <SectionTitle title="Шинэ" /> : null}
      {fresh.map((n) => (
        <Pressable key={n.id} accessibilityRole="button" onPress={() => open(n.id, n.to)} style={({ pressed }) => [s.row, pressed && { opacity: 0.7 }]}>
          <IconBox name={n.icon} tone="white" />
          <View style={{ flex: 1, gap: 2 }}><T v="smallBold">{n.title}</T><T v="caption">{n.text}</T></View>
          <View style={s.dot} />
        </Pressable>
      ))}
      {fresh.length ? <Button label="Бүгдийг уншсан болгох" icon="check" kind="plain" onPress={() => read(fresh.map((n) => n.id))} /> : null}
      {old.length ? <SectionTitle title="Өмнөх" /> : null}
      {old.map((n) => <ItemRow key={n.id} icon={n.icon} title={n.title} text={n.text} onPress={() => open(n.id, n.to)} />)}
      {list.length ? null : <Empty icon="bell" title="Мэдэгдэл алга" text="Вакцин, эмчийн цаг, зарын мэдээлэл энд гарна." />}
      <T v="caption">Апп хаалттай үед ирэх мэдэгдэл хараахан холбогдоогүй.</T>
    </Screen>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 10, backgroundColor: color.mint },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.orange, marginRight: 4 },
});
