import { useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../components/Screen';
import { Badge, Button, Card, Chips, Icon, Note, Row, T } from '../components/ui';
import { findVets, searchMaps } from '../lib/geo';
import { call, VETS } from '../lib/vets';
import { color, useTheme } from '../theme';

const FILTERS = [['all', 'Бүгд'], ['clinic', 'Эмнэлэг'], ['visits', 'Гэрт очдог']] as const;

export default function Vets() {
  useTheme();
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>('all');
  const list = VETS.filter((v) => filter === 'all' || !!v.visits === (filter === 'visits'));
  return (
    <Screen title="Малын эмнэлэг" sub="Улаанбаатар">
      <Note icon="phone" tone="orange">Очихоосоо өмнө залгаарай. Утас, цагийг нийтийн лавлахаас авсан тул өөрчлөгдсөн байж болно.</Note>
      <Chips options={FILTERS} value={filter} onChange={setFilter} />
      {list.map((v) => (
        <Card key={v.name}>
          <View style={{ gap: 8 }}>
            <Row><T v="h2" style={{ flex: 1 }}>{v.name}</T>{v.visits ? <Badge label="Гэрт очдог" /> : null}</Row>
            <Row style={{ gap: 8, alignItems: 'flex-start' }}><Icon name={v.visits ? 'house' : 'map-pin'} size={18} tint={color.muted} /><T v="small" style={{ flex: 1 }}>{v.address}</T></Row>
            {v.hours ? <Row style={{ gap: 8, alignItems: 'flex-start' }}><Icon name="clock" size={18} tint={color.muted} /><T v="small" style={{ flex: 1 }}>{v.hours}</T></Row> : null}
          </View>
          <View style={{ gap: 8 }}>
            {v.phones.map((p, i) => <Button key={p} label={p} icon="phone" kind={i ? 'soft' : 'primary'} onPress={() => call(p)} />)}
            {v.map ? <Button label="Газрын зураг" icon="map" kind="plain" onPress={() => searchMaps(v.map!)} /> : null}
          </View>
        </Card>
      ))}
      <Button label="Google Maps-аас өөр эмнэлэг хайх" icon="search" kind="soft" onPress={findVets} />
    </Screen>
  );
}
