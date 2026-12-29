import { useLocalSearchParams, useRouter } from 'expo-router';
import { Share, View } from 'react-native';
import { ContactButton, StepList } from '../../components/pieces';
import { Screen } from '../../components/Screen';
import { Button, Card, Chip, Empty, ItemRow, Note, Photo, T, toast } from '../../components/ui';
import { adoptables } from '../../data/samples';
import { formatDate, daysFromNow } from '../../lib/format';
import { setState, toggle, useStore } from '../../lib/store';

export default function AdoptDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { saved, adoptRequests } = useStore();
  const a = adoptables.find((x) => x.id === id);
  if (!a) return <Screen tab="find" title="Үрчлэх"><Empty icon="heart" title="Амьтан олдсонгүй" text="Жагсаалт руу буцна уу." /></Screen>;
  const sent = adoptRequests.includes(id);
  const heart = saved.includes(id);
  return (
    <Screen tab="find" title={a.name} sub={`${a.breed} · ${a.sex} · ${a.age}`}
      action={{ icon: 'share-2', label: 'Хуваалцах', onPress: () => { Share.share({ message: `[ЖИШЭЭ] ${a.name} шинэ гэр хайж байна. ${a.breed}, ${a.age}. ${a.about}` }).catch(() => toast('Энэ төхөөрөмж дээр хуваалцах боломжгүй байна.')); } }}>
      <Photo src={a.photo} style={{ width: '100%', aspectRatio: 350 / 300, borderRadius: 24 }} label={a.name} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{a.traits.map((x) => <Chip key={x} label={x} on />)}</View>
      <Card title="Миний тухай"><T c="#5D6963">{a.about}</T></Card>
      <Card title="Эрүүл мэнд">
        <ItemRow icon="syringe" title="Вакцин" text="Бүрэн хийгдсэн" />
        <ItemRow icon="pill" title="Туулгалт" text={formatDate(daysFromNow(-28))} />
        <ItemRow icon="shield-check" title="Ариутгал" text={a.young ? '6 сартайд хийлгэнэ' : 'Хийгдсэн'} />
      </Card>
      <Card title="Үрчлэх алхам"><StepList step={sent ? 1 : 0} steps={[['Хүсэлт илгээх'], ['Байгууллага холбогдох'], ['Амьтантай уулзах'], ['Гэрээ хийж гэртээ авах']]} /></Card>
      {sent ? <Note icon="circle-check">Хүсэлтээ бөглөсөн байна.</Note> : <Button label="Үрчлэх хүсэлт илгээх" icon="heart" onPress={() => router.push(`/adopt-form/${id}`)} />}
      <ContactButton label="Байгууллагатай холбогдох" kind="soft" who={a.org} />
      <Button label={heart ? 'Хадгалснаас хасах' : 'Хадгалах'} icon="bookmark" kind="plain" onPress={() => setState((s) => ({ saved: toggle(s.saved, id) }))} />
      <T v="caption">Жишээ амьтан, жишээ байгууллага.</T>
    </Screen>
  );
}
