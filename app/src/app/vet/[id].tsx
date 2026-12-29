import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Share } from 'react-native';
import { MiniMap, openMaps } from '../../components/Map';
import { Screen } from '../../components/Screen';
import { Button, Card, Chips, Empty, ItemRow, Note, Row, Sheet, StatTile, T, TextLink, toast } from '../../components/ui';
import { clinics } from '../../data/samples';
import { daysFromNow, formatDate, formatKm, formatTime } from '../../lib/format';
import { distanceKm, useCenter } from '../../lib/geo';
import { addEvent, setState, useStore } from '../../lib/store';

const WEEK = ['Ня', 'Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя'];
const TIMES = ['10:00', '11:00', '14:30', '16:00'];

export default function Vet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const clinic = clinics.find((c) => c.id === id);
  const { coords } = useCenter();
  const booked = useStore().appointments.find((a) => a.clinic === id && new Date(a.at).getTime() > Date.now());
  const [days] = useState(() => [1, 2, 3, 4].map((n) => new Date(daysFromNow(n))));
  const [day, setDay] = useState('1');
  const [time, setTime] = useState('11:00');
  const [done, setDone] = useState('');
  if (!clinic) return <Screen tab="more" title="Эмнэлэг"><Empty icon="stethoscope" title="Эмнэлэг олдсонгүй" text="Жагсаалт руу буцна уу." /></Screen>;

  function book() {
    const at = new Date(days[Number(day)]!);
    const [h, m] = time.split(':').map(Number);
    at.setHours(h!, m, 0, 0);
    const iso = at.toISOString();
    setState((s) => ({ appointments: [...s.appointments.filter((a) => a.clinic !== id), { clinic: id, at: iso }] }));
    setDone(`${formatDate(iso)}, ${time}`);
  }
  return (
    <Screen tab="more" title={clinic.name} sample sub={`${formatKm(distanceKm(coords, clinic))}`}
      action={{ icon: 'share-2', label: 'Хуваалцах', onPress: () => { Share.share({ message: `[ЖИШЭЭ] ${clinic.name}, ${clinic.district} дүүрэг, ${clinic.hours}` }).catch(() => toast('Энэ төхөөрөмж дээр хуваалцах боломжгүй байна.')); } }}>
      <Row style={{ alignItems: 'stretch' }}>
        <StatTile icon="clock" value={clinic.short} label="Ажлын цаг" />
        <StatTile icon="users" value={String(clinic.doctors.length)} label="Малын эмч" />
        <StatTile icon="message-circle" value={clinic.online ? 'Тийм' : 'Үгүй'} label="Онлайн зөвлөгөө" />
      </Row>
      <Card title="Эмч нар">{clinic.doctors.map((d) => <ItemRow key={d.name} icon="user" title={d.name} text={d.role} onPress={() => toast('Доороос өдөр, цагаа сонгоод захиална уу.')} />)}</Card>
      <Card title="Цаг авах">
        {booked ? <Note icon="calendar">Таны цаг: {formatDate(booked.at)}, {formatTime(booked.at)}. Шинээр сонговол солигдоно.</Note> : null}
        <Chips options={days.map((d, i) => [String(i), `${WEEK[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}`] as const)} value={day} onChange={setDay} />
        <Chips options={TIMES} value={time} onChange={setTime} />
        <Button label="Цаг авах" icon="calendar" onPress={book} />
      </Card>
      <Card title="Байршил" right={<TextLink label="Чиглэл" arrow onPress={() => openMaps(clinic)} />}>
        <MiniMap coords={clinic} kind="clinic" height={160} />
        <Row>
          <Button label="Залгах" icon="phone" kind="soft" style={{ flex: 1 }} onPress={() => toast('Жишээ эмнэлэг тул залгахгүй.')} />
          <Button label="Онлайн" icon="message-circle" kind="soft" style={{ flex: 1 }} onPress={() => (clinic.online ? router.push('/chat') : toast('Энэ эмнэлэг онлайн зөвлөгөө өгдөггүй.'))} />
        </Row>
      </Card>
      <Sheet open={!!done} onClose={() => setDone('')} title="Цагийг тэмдэглэлээ">
        <T v="bold">{clinic.name} · {done}</T>
        <Note>Жишээ эмнэлэг тул хүсэлт илгээгдээгүй. Цаг зөвхөн таны утсанд хадгалагдана.</Note>
        <Button label="Эрүүл мэнд рүү" onPress={() => { setDone(''); router.dismissTo('/health'); }} />
        {booked ? <Button label="Цагаа цуцлах" kind="plain" onPress={() => { setDone(''); setState((s) => ({ appointments: s.appointments.filter((a) => a.clinic !== id) })); addEvent({ icon: 'calendar', title: 'Эмчийн цаг цуцлагдлаа', text: clinic.name, to: `/vet/${id}` }); }} /> : null}
      </Sheet>
    </Screen>
  );
}
