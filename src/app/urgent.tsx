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
  const helper = mine !== undefined ? `${user?.name ?? 'Та'} (та)` : c.helper ? `${c.helper}, ${c.helperText}` : 'Одоогоор хэн ч яваагүй';
  function move(next: number, title: string) {
    setState((s) => ({ caseSteps: { ...s.caseSteps, [c.id]: next } }));
    addEvent({ icon: 'siren', title, text: c.title, to: `/urgent?id=${c.id}` });
    toast('Тэмдэглэлээ. Жишээ тохиолдол тул бусдад илгээгдэхгүй.');
  }
  const others = urgentCases.filter((x) => x.id !== c.id);
  return (
    <Screen tab="find" title="Яаралтай тусламж" sub={`${c.title} · ${timeAgo(c.at)}`}
      action={{ icon: 'share-2', label: 'Хуваалцах', onPress: () => { Share.share({ message: `[ЖИШЭЭ] Яаралтай тусламж: ${c.title}. ${c.place}, ${c.district} дүүрэг.` }).catch(() => toast('Энэ төхөөрөмж дээр хуваалцах боломжгүй байна.')); } }}>
      <Note icon="siren" tone="red">Амьтан гэмтсэн байж болзошгүй. Хүчээр бүү барь, зайтай хүлээ.</Note>
      <Photo src={c.photo} style={{ width: '100%', height: 230, borderRadius: 14 }} label={c.title} />
      <Card title="Одоогийн төлөв">
        <StepList step={step} steps={[['Мэдээлсэн', `${c.by}, ${formatTime(c.at)}`], ['Хүн очиж байна', step >= 1 ? helper : 'Одоогоор хэн ч яваагүй'], ['Мал эмнэлэгт хүргэсэн'], ['Аюулгүй, түр гэртэй']]} />
        <Note icon="users">Нэг хүн очиж байхад бусдад «Очиж байна» гэж харагдана.</Note>
      </Card>
      <Card title="Байршил">
        <MiniMap coords={c} kind="lost" />
        <ItemRow icon="map-pin" title={c.place} text={`${c.district} дүүрэг, ${formatKm(distanceKm(coords, c))}`} onPress={() => openMaps(c)} />
      </Card>
      <Card title="Би тусалж чадна">
        {mine === undefined ? <Button label="Би очиж байна" icon="hand-heart" onPress={() => move(1, 'Та тусламжид очиж байна')} />
          : mine === 1 ? <Button label="Эмнэлэгт хүргэлээ" icon="check" onPress={() => move(2, 'Амьтныг эмнэлэгт хүргэлээ')} />
          : mine === 2 ? <Button label="Аюулгүй, түр гэртэй боллоо" icon="check" onPress={() => move(3, 'Амьтан аюулгүй боллоо')} />
          : <Note icon="heart">Танд баярлалаа. Амьтан аюулгүй байна.</Note>}
        <Button label="Түр асарч чадна" icon="house" kind="soft" onPress={() => { addEvent({ icon: 'house', title: 'Түр асрах санал тэмдэглэлээ', text: c.title, to: `/urgent?id=${c.id}` }); toast('Саналыг тань утсанд тэмдэглэлээ.'); }} />
        <Button label="Ойрын мал эмнэлэг" icon="stethoscope" kind="soft" onPress={() => router.push('/vets')} />
        <T v="caption">24 цагт шинэчлэгдэхгүй бол мэдээлсэн хүнээс төлөвийг дахин асууна.</T>
      </Card>
      <SectionTitle title="Бусад яаралтай" />
      {others.map((o) => <ItemRow key={o.id} icon="siren" tone="red" title={o.title} text={`${o.place} · ${timeAgo(o.at)}`} onPress={() => router.setParams({ id: o.id })} />)}
      <ItemRow icon="camera" title="Шинэ тохиолдол мэдээлэх" text="Зураг, байршлаа илгээгээрэй" onPress={() => router.push('/report?kind=found')} />
      <T v="caption">Зохиомол жишээ тохиолдол.</T>
    </Screen>
  );
}
