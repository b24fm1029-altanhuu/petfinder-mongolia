import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Grid, PhotoTile, SponsorCard } from '../../components/pieces';
import { Screen } from '../../components/Screen';
import { Banner, Chips, Empty, ItemRow, Note, Sheet, Button, T, TextLink } from '../../components/ui';
import { adoptables } from '../../data/samples';
import { speciesName } from '../../lib/format';
import { useStore } from '../../lib/store';

const FILTERS = [['all', 'Бүгд'], ['dog', 'Нохой'], ['cat', 'Муур'], ['young', 'Гөлөг'], ['kids', 'Хүүхдэд ээлтэй']] as const;

export default function Adopt() {
  const router = useRouter();
  const { saved } = useStore();
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>('all');
  const [onlySaved, setOnlySaved] = useState(false);
  const [help, setHelp] = useState(false);
  const list = adoptables.filter((a) => (!onlySaved || saved.includes(a.id)) && (filter === 'all' || a.species === filter || (filter === 'young' && a.young) || (filter === 'kids' && a.kids)));
  return (
    <Screen tab="find" title="Үрчлүүлэх амьтад" sub="Шинэ гэр хүлээж байна" action={{ icon: 'heart', label: 'Хадгалсан', onPress: () => setOnlySaved(!onlySaved), dot: onlySaved }}>
      <Banner right icon="hand-heart" title="Нэг үрчлэлт, нэг шинэ амьдрал" text="Хамгаалах байгууллагын баталгаажуулсан амьтад" />
      <Chips options={FILTERS} value={filter} onChange={setFilter} />
      {onlySaved ? <Note icon="heart" right={<TextLink label="Бүгд" onPress={() => setOnlySaved(false)} />}>Хадгалсан амьтад</Note> : null}
      <ItemRow icon="plus" title="Амьтнаа үрчлүүлэх" text="Зар оруулаад сайн эзэн олох" onPress={() => router.push('/adopt-post')} />
      <ItemRow icon="megaphone" title="Бүх зар" text="Бараа, үйлчилгээ, үрчлүүлэх зар" onPress={() => router.push('/market')} />
      {list.length ? (
        <Grid>{list.map((a) => <PhotoTile key={a.id} photo={a.photo} badge={saved.includes(a.id) ? '♥ Үрчлүүлнэ' : 'Үрчлүүлнэ'} title={a.name} text={`${speciesName[a.species]} · ${a.age}`} onPress={() => router.push(`/adopt/${a.id}`)} />)}</Grid>
      ) : <Empty icon="heart" title={onlySaved ? 'Хадгалсан амьтан алга' : 'Амьтан олдсонгүй'} text={onlySaved ? 'Амьтны хуудсан дээрх зүрхийг дарж хадгална.' : 'Шүүлтүүрээ өөрчлөөд үзээрэй.'} />}
      <ItemRow icon="hand-heart" title="Сайн дурын ажилд нэгдэх" text="Хоол, эмчилгээ, түр асрамж" onPress={() => setHelp(true)} />
      <ItemRow icon="camera" title="Эзэнгүй амьтан мэдээлэх" text="Зураг, байршлаа илгээгээрэй" onPress={() => router.push('/report?kind=found')} />
      <SponsorCard title="Шинэ гэртээ бэлдэх багц" text="Жишээ брэнд. Ор, таваг, хоол" />
      <T v="caption">Амьтад, байгууллагууд нь жишээ.</T>
      <Sheet open={help} onClose={() => setHelp(false)} title="Сайн дурын ажил">
        <T v="small">Түр асрах, хоол хүргэх, эмнэлэгт дагалдах хүсэлтүүд хамгаалах байгууллагууд холбогдсоны дараа энд гарна.</T>
        <Button label="Яаралтай тусламж үзэх" icon="siren" kind="soft" onPress={() => { setHelp(false); router.push('/urgent'); }} />
      </Sheet>
    </Screen>
  );
}
