import { useLocalSearchParams, useRouter } from 'expo-router';
import { Share } from 'react-native';
import { MiniMap, openMaps } from '../components/Map';
import { StepList } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Button, Card, ItemRow, Note, Photo, SectionTitle, T, toast } from '../components/ui';
import { urgentCases } from '../data/samples';
import { formatKm, formatTime, timeAgo } from '../lib/format';
import { distanceKm, useCenter } from '../lib/geo';
import { addEvent, setState, useStore } from '../lib/store';

export default function Urgent() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { coords } = useCenter();
  const { caseSteps, user } = useStore();
  const c = urgentCases.find((x) => x.id === id) ?? urgentCases[0]!;
  const mine = caseSteps[c.id];
  const step = mine ?? c.step;
  const helper = mine !== undefined ? `${user?.name ?? 'Та'} (та)` : c.helper ? `${c.helper}, ${c.helperText}` : 'Хэн ч очоогүй байна';
  function move(next: number, title: string) {
    setState((s) => ({ caseSteps: { ...s.caseSteps, [c.id]: next } }));
    addEvent({ icon: 'siren', title, text: c.title, to: `/urgent?id=${c.id}` });
    toast('Тэмдэглэлээ. Жишээ тохиолдол тул бусдад илгээгдэхгүй.');
  }
  const others = urgentCases.filter((x) => x.id !== c.id);
  return (
    <Screen tab="more" title="Яаралтай тусламж" sample sub={`${c.title}, ${timeAgo(c.at)}`}
      action={{ icon: 'share-2', label: 'Хуваалцах', onPress: () => { Share.share({ message: `[ЖИШЭЭ] Яаралтай тусламж: ${c.title}. ${c.place}, ${c.district} дүүрэг.` }).catch(() => toast('Энэ төхөөрөмж дээр хуваалцах боломжгүй байна.')); } }}>
      <Note icon="siren" tone="red">Хүчээр бүү барь. Зайтай хүлээгээрэй.</Note>
      <Photo src={c.photo} style={{ width: '100%', height: 230, borderRadius: 14 }} label={c.title} />
      <Card title="Одоо ямар байна?">
        <StepList step={step} steps={[['Мэдээлсэн', `${c.by}, ${formatTime(c.at)}`], ['Хүн очиж байна', step >= 1 ? helper : 'Хэн ч очоогүй байна'], ['Эмнэлэгт хүргэсэн'], ['Аюулгүй болсон']]} />
      </Card>
      <Card title="Байршил">
        <MiniMap coords={c} kind="lost" />
        <ItemRow icon="map-pin" title={c.place} text={`${c.district} дүүрэг, ${formatKm(distanceKm(coords, c))}`} onPress={() => openMaps(c)} />
      </Card>
      <Card title="Туслах">
        {mine === undefined ? <Button label="Би очиж байна" icon="hand-heart" onPress={() => move(1, 'Та тусламжид очиж байна')} />
          : mine === 1 ? <Button label="Эмнэлэгт хүргэлээ" icon="check" onPress={() => move(2, 'Амьтныг эмнэлэгт хүргэлээ')} />
          : mine === 2 ? <Button label="Аюулгүй боллоо" icon="check" onPress={() => move(3, 'Амьтан аюулгүй боллоо')} />
          : <Note icon="heart">Танд баярлалаа. Амьтан аюулгүй байна.</Note>}
        <Button label="Түр асарч чадна" icon="house" kind="soft" onPress={() => { addEvent({ icon: 'house', title: 'Түр асрах санал тэмдэглэлээ', text: c.title, to: `/urgent?id=${c.id}` }); toast('Саналыг тань утсанд тэмдэглэлээ.'); }} />
        <Button label="Ойрын эмнэлэг" icon="stethoscope" kind="soft" onPress={() => router.push('/vets')} />
      </Card>
      <SectionTitle title="Бусад яаралтай" />
      {others.map((o) => <ItemRow key={o.id} icon="siren" tone="red" title={o.title} text={`${o.place} · ${timeAgo(o.at)}`} onPress={() => router.setParams({ id: o.id })} />)}
      <ItemRow icon="camera" title="Гэмтсэн амьтан мэдээлэх" text="Зураг, газрыг нь оруулна" onPress={() => router.push('/report?kind=found')} />
    </Screen>
  );
}
