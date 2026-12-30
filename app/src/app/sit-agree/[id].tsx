import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Screen } from '../../components/Screen';
import { sitTitle, Tick } from '../../components/sitting';
import { Button, Card, Chips, Empty, Failed, Field, Input, Loading, Note, T, toast } from '../../components/ui';
import { getChat, sendMessage, type ChatInfo } from '../../lib/chats';
import { formatDate, formatTime } from '../../lib/format';
import { getSit, MODES, pickSitter, type Sit } from '../../lib/sits';
import { toggle } from '../../lib/store';
import { useTheme } from '../../theme';

/** Эзэн нь сонгохын өмнөх шалгах жагсаалт, бичгээр үлдэх тохиролцоо. */
export default function SitAgree() {
  useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<{ chat: ChatInfo; sit: Sit } | null>();
  const [error, setError] = useState('');
  const [done, setDone] = useState<string[]>([]);
  const [care, setCare] = useState('');
  const [pay, setPay] = useState<'no' | 'yes'>('no');
  const [sum, setSum] = useState('');
  const [vet, setVet] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    setError('');
    try {
      const chat = await getChat(id);
      const sit = chat?.owner && chat.sitId ? await getSit(chat.sitId) : null;
      setData(chat && sit ? { chat, sit } : null);
      setCare((c) => c || (sit?.note ?? ''));
    } catch (e) { setError((e as Error).message); }
  }
  useEffect(() => { load(); }, [id]);
  if (!data) return <Screen title="Тохирох">{error ? <Failed text={error} onRetry={load} /> : data === undefined ? <Loading /> : <Empty icon="circle-alert" title="Зар олдсонгүй" text="Хаагдсан байж магадгүй." />}</Screen>;
  const { chat, sit } = data;

  const checks = [
    'Биечлэн уулзаж, амьтантайгаа танилцуулсан', 'Бичиг баримтыг нь үзэж, утсаа солилцсон', 'Вакцин, эм, харшлын талаар хэлсэн', 'Эмчилгээний зардлыг хэн төлөхийг тохирсон',
    ...(sit.mode === 'away' ? [] : ['Түлхүүр өгөх бол биечлэн өгнө, үнэт зүйлээ хадгалсан']),
  ];
  const ready = checks.every((c) => done.includes(c));

  async function agree() {
    if (!ready) return toast('Жагсаалтыг бүгдийг тэмдэглэнэ үү.', true);
    if (pay === 'yes' && !sum.trim()) return toast('Хөлсөө бичнэ үү.', true);
    setBusy(true);
    try {
      await pickSitter(id);
      const when = (iso: string) => `${formatDate(iso)}, ${formatTime(iso)}`;
      const text = [
        'Тохиролцоо', `Амьтан: ${sitTitle(sit)}`, `Эхлэх: ${when(sit.startAt)}`, `Дуусах: ${when(sit.endAt)}`,
        care.trim() && `Арчилгаа: ${care.trim()}`, `Хөлс: ${pay === 'no' ? 'хөлсгүй' : sum.trim()}`, vet.trim() && `Малын эмч: ${vet.trim()}`,
        'Зөвшөөрч байвал «Зөвшөөрлөө» гэж хариулна уу.',
      ].filter(Boolean).join('\n');
      // Сонголт аль хэдийн хадгалагдсан тул мессеж явахгүй бол тэр тухай л хэлнэ.
      await sendMessage(id, text).then(() => toast('Тохиролцоог чатаар илгээлээ.'), () => toast('Сонголоо, харин тохиролцоо илгээгдсэнгүй. Чатаар өөрөө бичээрэй.', true));
      if (router.canGoBack()) router.back(); else router.replace(`/chat/${id}`);
    } catch (e) {
      toast((e as Error).message, true);
      setBusy(false);
    }
  }
  if (sit.status !== 'open' || sit.over) return <Screen title="Тохирох"><Empty icon="circle-check" title={chat.chosen ? `${chat.name}: сонгосон` : 'Зар нээлттэй биш'} text="Өөр хүн сонгох бол зараа дахин нээнэ." ><Button label="Зараа харах" kind="soft" onPress={() => router.replace(`/sit/${sit.id}`)} /></Empty></Screen>;
  return (
    <Screen title={`${chat.name}: харуулах`}>
      <Card title="Эхлээд шалгаарай">
        {checks.map((c) => <Tick key={c} label={c} on={done.includes(c)} onPress={() => setDone((d) => toggle(d, c))} />)}
      </Card>
      <Field label="Арчилгаа" optional><Input multiline value={care} onChangeText={setCare} maxLength={500} placeholder="Хоол, салхилга, эм" /></Field>
      <Field label="Хөлс"><Chips options={[['no', 'Хөлсгүй'], ['yes', 'Хөлстэй']] as const} value={pay} onChange={setPay} /></Field>
      {pay === 'yes' ? <Input accessibilityLabel="Хөлсний дүн" value={sum} onChangeText={setSum} maxLength={60} placeholder="Өдөрт 20,000₮" /> : null}
      <Field label="Малын эмчийн дугаар" optional><Input value={vet} onChangeText={setVet} maxLength={80} placeholder="Эмнэлгийн нэр, утас" /></Field>
      <Note icon="info">PetFinder энэ хүнийг шалгаагүй бөгөөд тохиролцоог баталгаажуулдаггүй.</Note>
      <Button label="Сонгоод тохиролцоог илгээх" icon="check" busy={busy} disabled={!ready} onPress={agree} />
      {ready ? null : <T v="caption">Жагсаалтыг бүгдийг тэмдэглэсний дараа сонгоно.</T>}
    </Screen>
  );
}
