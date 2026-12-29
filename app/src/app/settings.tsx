import { useRouter } from 'expo-router';
import { useState } from 'react';
import type { IconName } from '../components/icons';
import { Screen } from '../components/Screen';
import { Button, Card, ItemRow, Sheet, T, TextLink, Toggle, toast } from '../components/ui';
import { askReminders, testReminder } from '../lib/reminders';
import { locate } from '../lib/geo';
import { setState, signOut, useStore, type Settings } from '../lib/store';

type Key = Exclude<keyof Settings, 'radius'>;

export default function SettingsScreen() {
  const router = useRouter();
  const { settings } = useStore();
  const [sheet, setSheet] = useState<'' | 'out'>('');
  const groups: [string, [Key, IconName, string, string][]][] = [
    ['Утасны сануулга', [
      ['vaccine', 'syringe', 'Вакцин, эмчийн цаг', 'Апп хаалттай үед ч ирнэ'],
    ]],
    ['Апп доторх мэдэгдэл', [
      ['nearby', 'map-pin', 'Ойролцоох зар', `${settings.radius} км дотор`],
      ['match', 'search', 'Төстэй амьтан', 'Таны зартай төстэй нь'],
      ['feeding', 'utensils', 'Хооллох цаг', 'Өглөө, орой'],
    ]],
    ['Бусад', [
      ['location', 'map-pin', 'Байршил ашиглах', 'Ойрын зарыг харуулна'],
      ['reduceMotion', 'eye', 'Хөдөлгөөн багасгах', 'Дэлгэц тайван солигдоно'],
    ]],
  ];
  function set(key: Key, on: boolean) {
    setState((s) => ({ settings: { ...s.settings, [key]: on } }));
    if (key === 'location') locate();
    if (key === 'vaccine' && on) askReminders().then((ok) => { if (!ok) toast('Утасны тохиргооноос мэдэгдлийг зөвшөөрнө үү.'); }, () => {});
  }
  async function test() {
    const ok = await testReminder().catch(() => false);
    toast(ok ? '5 секундийн дараа мэдэгдэл ирнэ.' : 'Мэдэгдэл асаагүй байна. Утасны тохиргооноос зөвшөөрнө үү.');
  }
  return (
    <Screen title="Тохиргоо">
      {groups.map(([title, rows]) => (
        <Card key={title} title={title}>
          {rows.map(([key, icon, name, text]) => <ItemRow key={key} plain icon={icon} title={name} text={text} right={<Toggle label={name} on={settings[key]} onChange={(on) => set(key, on)} />} />)}
          {title === 'Утасны сануулга' && settings.vaccine ? <Button label="Сануулгыг турших" icon="bell" kind="soft" onPress={test} /> : null}
        </Card>
      ))}
      <Button label="Бүртгэлээс гарах" icon="log-out" kind="soft" onPress={() => setSheet('out')} />
      <TextLink label="Админы дэлгэц (загвар)" onPress={() => router.push('/admin')} />
      <Sheet open={sheet === 'out'} onClose={() => setSheet('')} title="Бүртгэлээс гарах уу?">
        <T v="small">Амьтад, зарууд тань энэ утсанд үлдэнэ. Дараа нь буцаж орж болно.</T>
        <Button label="Гарах" icon="log-out" onPress={() => { setSheet(''); signOut(); }} />
        <Button label="Болих" kind="plain" onPress={() => setSheet('')} />
      </Sheet>
    </Screen>
  );
}
