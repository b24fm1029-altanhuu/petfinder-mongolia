import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { HomePet } from '../components/pieces';
import { Screen } from '../components/Screen';
import { Appear, Empty, Failed, RowBones, T } from '../components/ui';
import { listReunited, type Reunited } from '../lib/reports';
import { useTheme } from '../theme';

export default function HomeAgain() {
  useTheme();
  const [list, setList] = useState<Reunited[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => listReunited().then((r) => { setList(r); setError(''); }, (e: Error) => setError(e.message)), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return (
    <Screen title="Гэртээ харьсан" onRefresh={load}>
      {error ? <Failed text={error} onRetry={load} /> : !list ? <RowBones /> : list.length ? (
        <>
          <T v="small">Эзэнтэйгээ уулзсан амьтад.</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {list.map((p, i) => <View key={p.id} style={{ width: '48%', flexGrow: 1, maxWidth: '50%' }}><Appear index={i}><HomePet pet={p} /></Appear></View>)}
          </View>
        </>
      ) : <Empty icon="heart" title="Анхны баярт мэдээг хүлээж байна" text="Амьтан эзэндээ очиход зураг нь энд гарна." />}
    </Screen>
  );
}
