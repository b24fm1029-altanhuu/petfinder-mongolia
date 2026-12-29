import { useState } from 'react';
import type { IconName } from '../components/icons';
import { Screen } from '../components/Screen';
import { Button, Card, ItemRow, Sheet, T, Toggle, toast } from '../components/ui';
import { askReminders, testReminder } from '../lib/reminders';
import { locate } from '../lib/geo';
import { deleteAccount, logout } from '../lib/session';
import { setState, useStore, type Settings } from '../lib/store';

type Key = Exclude<keyof Settings, 'radius'>;

export default function SettingsScreen() {
  const { settings } = useStore();
  const [sheet, setSheet] = useState<'' | 'out' | 'delete'>('');
  const [busy, setBusy] = useState(false);
  const groups: [string, [Key, IconName, string, string][]][] = [
    ['Утасны сануулга', [
      ['vaccine', 'syringe', 'Вакцин', 'Апп хаалттай үед ч ирнэ'],
    ]],
    ['Апп доторх мэдэгдэл', [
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
  async function remove() {
    setBusy(true);
    try {
      await deleteAccount();
    } catch (e) {
      toast((e as Error).message, true);
    }
    setBusy(false);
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
      <Button label="Бүртгэл устгах" icon="trash-2" kind="plain" onPress={() => setSheet('delete')} />
      <Sheet open={sheet === 'out'} onClose={() => setSheet('')} title="Бүртгэлээс гарах уу?">
        <T v="small">Зар, чат тань серверт, амьтад тань энэ утсанд үлдэнэ. Дараа нь буцаж орж болно.</T>
        <Button label="Гарах" icon="log-out" onPress={() => { setSheet(''); logout(); }} />
        <Button label="Болих" kind="plain" onPress={() => setSheet('')} />
      </Sheet>
      <Sheet open={sheet === 'delete'} onClose={() => setSheet('')} title="Бүртгэлээ устгах уу?">
        <T v="small">Таны бүртгэл, зар, зураг, чат бүгд серверээс устана. Буцаах боломжгүй.</T>
        <Button label="Бүрмөсөн устгах" icon="trash-2" busy={busy} onPress={remove} />
        <Button label="Болих" kind="plain" onPress={() => setSheet('')} />
      </Sheet>
    </Screen>
  );
}
