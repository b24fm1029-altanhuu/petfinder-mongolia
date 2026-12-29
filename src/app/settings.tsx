import { useState } from 'react';
import type { IconName } from '../components/icons';
import { Screen } from '../components/Screen';
import { Button, Card, ItemRow, Note, Sheet, T, Toggle } from '../components/ui';
import { locate } from '../lib/geo';
import { setState, signOut, useStore, type Settings } from '../lib/store';

type Key = Exclude<keyof Settings, 'radius'>;

export default function SettingsScreen() {
  const { settings } = useStore();
  const [sheet, setSheet] = useState<'' | 'lang' | 'out'>('');
  const groups: [string, [Key, IconName, string, string][]][] = [
    ['Мэдэгдэл', [
      ['match', 'sparkles', 'AI тохирол', 'Төстэй амьтан олдоход'],
      ['nearby', 'map-pin', 'Ойролцоох зар', `${settings.radius} км радиуст`],
      ['vaccine', 'syringe', 'Вакцин, эмчилгээ', '14 хоногийн өмнөөс'],
      ['feeding', 'utensils', 'Хооллох цаг', 'Хуваарийн дагуу'],
    ]],
    ['Нууцлал', [
      ['location', 'map-pin', 'Байршил ашиглах', 'Зөвхөн апп нээлттэй үед'],
      ['hidePhone', 'phone', 'Утас нуух', 'Зөвшөөрсөн хүнд харагдана'],
    ]],
    ['Харагдац', [['reduceMotion', 'eye', 'Хөдөлгөөн багасгах', 'Анимэйшнийг хязгаарлана']]],
  ];
  function set(key: Key, on: boolean) {
    setState((s) => ({ settings: { ...s.settings, [key]: on } }));
    if (key === 'location') locate();
  }
  return (
    <Screen title="Тохиргоо">
      {groups.map(([title, rows]) => (
        <Card key={title} title={title}>
          {rows.map(([key, icon, name, text]) => <ItemRow key={key} plain icon={icon} title={name} text={text} right={<Toggle label={name} on={settings[key]} onChange={(on) => set(key, on)} />} />)}
          {title === 'Харагдац' ? <ItemRow icon="globe" title="Хэл" text="Монгол" onPress={() => setSheet('lang')} /> : null}
        </Card>
      ))}
      <Button label="Бүртгэлээс гарах" icon="log-out" kind="soft" onPress={() => setSheet('out')} />
      <T v="caption">Мэдэгдэл апп дотор харагдана. Апп хаалттай үед ирэх мэдэгдэл хараахан холбогдоогүй.</T>
      <Sheet open={sheet === 'lang'} onClose={() => setSheet('')} title="Хэл"><ItemRow icon="globe" title="Монгол" text="Сонгосон" on /><Note>Одоогоор зөвхөн монгол хэлтэй.</Note></Sheet>
      <Sheet open={sheet === 'out'} onClose={() => setSheet('')} title="Бүртгэлээс гарах уу?">
        <T v="small">Амьтад, зарууд тань энэ утсанд үлдэнэ. Ижил утасны дугаараар буцаж нэвтэрнэ.</T>
        <Button label="Гарах" icon="log-out" onPress={() => { setSheet(''); signOut(); }} />
        <Button label="Болих" kind="plain" onPress={() => setSheet('')} />
      </Sheet>
    </Screen>
  );
}
