import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { IconName } from '../../components/icons';
import { PhotoTile, SponsorCard } from '../../components/pieces';
import { Screen } from '../../components/Screen';
import { Badge, Button, Icon, IconBox, ListCard, Photo, Row, SectionTitle, T, TextLink } from '../../components/ui';
import { sampleReports } from '../../data/reports';
import { clinics } from '../../data/samples';
import { ageOf, formatKm, shortDate, speciesName } from '../../lib/format';
import { distanceKm } from '../../lib/geo';
import { useNotifs } from '../../lib/notifs';
import { setState, useStore } from '../../lib/store';
import type { Report } from '../../lib/types';
import { useNearby } from '../../lib/useNearby';
import { color, font } from '../../theme';

const QUICK: { icon: IconName; label: string; to: string; red?: boolean }[] = [
  { icon: 'store', label: 'Дэлгүүр', to: '/shop' },
  { icon: 'heart', label: 'Үрчлэх', to: '/adopt' },
  { icon: 'hand-heart', label: 'Үрчлүүлэх', to: '/adopt-post' },
  { icon: 'siren', label: 'Яаралтай', to: '/urgent', red: true },
];

export default function Home() {
  const router = useRouter();
  const { user, pets } = useStore();
  const { list, center } = useNearby();
  const notifs = useNotifs().slice(0, 3);
  const [q, setQ] = useState('');
  const name = user?.name ?? '';
  const ask = (text: string) => { router.push(text ? { pathname: '/chat', params: { q: text } } : '/chat'); setQ(''); };

  // Ойролцоо зар байхгүй бол жишээг харуулна.
  const near = (kind: Report['kind']) => (list ?? []).filter((r) => r.kind === kind).sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt))[0];
  const pick = (kind: Report['kind'], id: string) => list?.find((r) => r.id === id) ?? near(kind) ?? sampleReports.find((r) => r.id === id)!;
  const tiles = [pick('lost', 's1'), pick('found', 's5')];
  const byDistance = clinics.map((c) => ({ ...c, km: distanceKm(center.coords, c) })).sort((a, b) => a.km - b.km);

  return (
    <Screen tab="home" root onTitle={() => router.push('/profile')} title={`Сайн уу, ${name}`} sub={pets.length ? 'Амьтад тань өнөөдөр сайн байна' : 'PetFinder-т тавтай морил'}>
      <View style={s.hero}>
        <Photo src="hero" style={{ height: 270 }} />
        <View style={{ padding: 20, paddingTop: 8, gap: 16 }}>
          <T v="h1" c={color.inverse}>{name}, амьтан тань өнөөдөр ямар байна?</T>
          <View style={s.ask}>
            <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => ask(q.trim())} placeholder="Асуултаа бичнэ үү" placeholderTextColor={color.muted}
              accessibilityLabel="PET AI-аас асуух" returnKeyType="send" style={s.askInput} />
            <Pressable accessibilityRole="button" accessibilityLabel="Асуух" onPress={() => ask(q.trim())} style={s.askButton}>
              <Icon name="arrow-right" tint={color.inverse} />
            </Pressable>
          </View>
          <View style={{ gap: 8, alignItems: 'flex-start' }}>
            {['Ямар хоол тохирох вэ?', 'Хоол идэхгүй байна', 'Вакцины хугацаа'].map((text) => (
              <Pressable key={text} accessibilityRole="button" onPress={() => ask(text)} style={s.askChip}><T v="smallBold">{text}</T></Pressable>
            ))}
          </View>
        </View>
      </View>

      <Row style={{ gap: 7.3 }}>
        {QUICK.map((x) => (
          <Pressable key={x.label} accessibilityRole="button" onPress={() => router.push(x.to)}
            style={({ pressed }) => [s.quick, x.red && { backgroundColor: color.redSoft, borderColor: color.redSoft }, pressed && { opacity: 0.7 }]}>
            <Icon name={x.icon} size={22} tint={x.red ? color.red : color.brand} />
            <T v="captionBold" c={x.red ? color.red : color.text} numberOfLines={1} adjustsFontSizeToFit>{x.label}</T>
          </Pressable>
        ))}
      </Row>

      <ListCard title="Миний амьтад" right={<TextLink label="Бүгд" onPress={() => router.navigate('/pets')} />}>
        {pets.slice(0, 3).map((p) => {
          const next = p.vaccines.filter((v) => v.kind === 'vaccine' && v.next).sort((a, b) => a.next.localeCompare(b.next))[0];
          const soon = next && new Date(next.next).getTime() - Date.now() < 14 * 86400_000;
          return (
            <Pressable key={p.id} accessibilityRole="button" onPress={() => { setState({ petId: p.id }); router.navigate('/pets'); }}>
              <Row>
                <Photo src={p.photo} style={{ width: 48, height: 48, borderRadius: 12 }} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T v="smallBold">{p.name}</T>
                  <T v="caption">{[p.breed || speciesName[p.species], ageOf(p.born), `${p.weight} кг`].join(' · ')}</T>
                </View>
                {next ? <Badge center label={`Вакцин ${shortDate(next.next)}`} tone={soon ? 'orange' : 'mint'} /> : null}
              </Row>
            </Pressable>
          );
        })}
        {pets.length ? null : <Button label="Амьтнаа бүртгэх" icon="plus" kind="soft" onPress={() => router.push('/pet-form')} />}
      </ListCard>

      <View style={{ gap: 12 }}>
        <SectionTitle title="Алга болсон, олдсон" right={<TextLink label="Бүгд" onPress={() => router.navigate('/find')} />} />
        <Row style={{ alignItems: 'stretch' }}>
          {tiles.map((r) => (
            <View key={r.id} style={{ flex: 1 }}>
              <PhotoTile full photo={r.photo} badge={r.kind === 'lost' ? 'Төөрсөн' : 'Олдсон'} tone={r.kind === 'lost' ? 'orange' : 'mint'}
                title={r.name || speciesName[r.species]} text={`${r.kind === 'lost' ? r.breed || r.color : r.breed.replace(/ муур$/, '') || r.color} · ${r.place}`} onPress={() => router.push(`/pet/${r.id}`)} />
            </View>
          ))}
        </Row>
        <Row>
          <Button label="Алга болсон" onPress={() => router.push('/report?kind=lost')} style={{ flex: 1 }} />
          <Button label="Олдсон" kind="soft" onPress={() => router.push('/report?kind=found')} style={{ flex: 1 }} />
        </Row>
      </View>

      {notifs.length ? (
        <ListCard title="Сүүлийн үйл явдал" right={<TextLink label="Мэдэгдэл" onPress={() => router.push('/notifications')} />}>
          {notifs.map((n) => (
            <Pressable key={n.id} accessibilityRole="button" onPress={() => router.navigate(n.to)}>
              <Row>
                <IconBox name={n.icon} tone={n.soon ? 'orange' : 'mint'} size={40} />
                <View style={{ flex: 1, gap: 2 }}><T v="smallBold">{n.title}</T><T v="caption">{n.text}</T></View>
              </Row>
            </Pressable>
          ))}
        </ListCard>
      ) : null}

      <ListCard title="Ойролцоох эмнэлэг" right={<TextLink label="Бүгд" onPress={() => router.push('/vets')} />}>
        {byDistance.slice(0, 2).map((c) => (
          <Pressable key={c.id} accessibilityRole="button" onPress={() => router.push(`/vet/${c.id}`)}>
            <Row>
              <IconBox name="stethoscope" size={40} />
              <View style={{ flex: 1, gap: 2 }}><T v="smallBold">{c.name}</T><T v="caption">{`${c.district} · ${formatKm(c.km)} · ${c.hours}`}</T></View>
              <Icon name="chevron-right" />
            </Row>
          </Pressable>
        ))}
      </ListCard>
      <SponsorCard />
    </Screen>
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: color.brand, borderRadius: 14, overflow: 'hidden' },
  ask: { height: 56, flexDirection: 'row', alignItems: 'center', backgroundColor: color.card, borderRadius: 10, paddingLeft: 16, paddingRight: 6 },
  askInput: { flex: 1, minWidth: 0, height: 56, fontFamily: font.regular, fontSize: 15, color: color.text },
  askButton: { width: 44, height: 44, borderRadius: 8, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center' },
  askChip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 8, backgroundColor: color.card },
  quick: { flex: 1, height: 75, gap: 8, paddingHorizontal: 2, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
});
