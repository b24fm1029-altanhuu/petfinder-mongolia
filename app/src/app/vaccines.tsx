import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { PetSelect } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Badge, Button, Card, ItemRow, Note, Row, Segments, T } from '../components/ui';
import { useAiReady } from '../lib/ai';
import { ageOf, daysLeft, formatDate, speciesName } from '../lib/format';
import { usePet } from '../lib/store';
import type { Species } from '../lib/types';
import { ageWeeks, isDue, stepsFor } from '../lib/vaccines';
import { color, themed, useTheme } from '../theme';

/** Ямар вакцин хэзээ хийлгэх ерөнхий хуваарь. Сонгосон амьтны насыг тэмдэглэнэ. */
export default function Vaccines() {
  useTheme();
  const router = useRouter();
  const pet = usePet();
  const aiReady = useAiReady();
  const [chosen, setChosen] = useState<Species>('dog');
  const species = pet?.species ?? chosen;
  const weeks = pet ? ageWeeks(pet) : -1;
  const upNext = pet ? stepsFor(species).findIndex((x) => weeks <= x.to) : -1;
  const due = pet?.vaccines.filter(isDue) ?? [];
  return (
    <Screen title="Вакцины хуваарь">
      {pet ? <PetSelect text={`${speciesName[pet.species]}, ${ageOf(pet.born)}`} /> : <Segments options={[['dog', 'Нохой'], ['cat', 'Муур']] as const} value={chosen} onChange={setChosen} />}
      {due.map((v, i) => <ItemRow key={i} icon="syringe" tone="orange" title={v.name} text={`${formatDate(v.next)} (${daysLeft(v.next)})`} onPress={() => router.navigate('/pets')} />)}
      <Card>
        {stepsFor(species).map((x, i, all) => {
          const now = pet && weeks >= x.from && weeks <= x.to;
          const soon = i === upNext && !now;
          return (
            <Row key={i} style={{ alignItems: 'stretch', gap: 14 }}>
              <View style={{ alignItems: 'center', width: 16 }}>
                <View style={[s.dot, now && { backgroundColor: color.orange, borderColor: color.orange }]} />
                {i < all.length - 1 ? <View style={s.line} /> : null}
              </View>
              <View style={{ flex: 1, gap: 2, paddingBottom: i < all.length - 1 ? 18 : 0 }}>
                <Row style={{ gap: 8 }}><T v="captionBold" c={color.muted}>{x.age}</T>{now ? <Badge label="Одоо" tone="orange" /> : soon ? <Badge label="Дараагийнх" /> : null}</Row>
                <T v="bold">{x.title}</T>
                <T v="small">{x.text}</T>
              </View>
            </Row>
          );
        })}
      </Card>
      <Card title="Өмнөх вакцин нь мэдэгдэхгүй юу?">
        <T v="small">Ихэвчлэн хавсарсан вакциныг 3–4 долоо хоногийн зайтай 2 удаа, галзуугийнхыг 1 удаа хийлгээд эхэлнэ. Эмчдээ хэлээрэй.</T>
      </Card>
      <Button label={pet ? 'Вакцинаа бүртгэх' : 'Амьтнаа бүртгэх'} icon="plus" onPress={() => (pet ? router.navigate('/pets') : router.push('/pet-form'))} />
      <Button label="Малын эмнэлэгт залгах" icon="phone" kind="soft" onPress={() => router.push('/vets')} />
      {aiReady ? <Button label="PET AI-аас асуух" icon="sparkles" kind="plain" onPress={() => router.push({ pathname: '/ai', params: { q: 'Вакцины талаар асууя: ' } })} /> : null}
      <Note icon="info">Энэ бол WSAVA болон UC Davis-ийн удирдамжид үндэслэсэн ерөнхий хуваарь. Яг хэзээ, ямар вакцин хийхийг малын эмч шийднэ.</Note>
    </Screen>
  );
}

const s = themed(() => ({
  dot: { width: 16, height: 16, borderRadius: 8, marginTop: 3, borderWidth: 3, borderColor: color.green, backgroundColor: color.card },
  line: { flex: 1, width: 2, marginTop: 4, backgroundColor: color.line },
}));
