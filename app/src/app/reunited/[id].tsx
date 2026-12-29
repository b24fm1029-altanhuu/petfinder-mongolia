import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import type { IconName } from '../../components/icons';
import { Button, buzz, Failed, Icon, Loading, Photo, T, toast } from '../../components/ui';
import { awayFor, titleOf } from '../../lib/format';
import { getReport } from '../../lib/reports';
import { getState } from '../../lib/store';
import type { Report } from '../../lib/types';
import { color, themed, useTheme } from '../../theme';

/** Амьтан эзэндээ очсон мөч. Зар хаасны дараа нэг удаа харагдана. */
export default function ReunitedScreen() {
  useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const card = useRef<ComponentRef<typeof View>>(null);
  const [report, setReport] = useState<Report | null>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pop] = useState(() => new Animated.Value(getState().settings.reduceMotion ? 1 : 0));
  const load = () => getReport(id).then((r) => { setReport(r); setError(''); }, (e: Error) => setError(e.message));
  useEffect(() => { load(); }, [id]);
  useEffect(() => {
    if (!report) return;
    buzz('success');
    Animated.spring(pop, { toValue: 1, speed: 6, bounciness: 12, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [!!report]);

  async function share() {
    setBusy(true);
    try {
      const uri = await captureRef(card, { format: 'jpg', quality: 0.92, result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile' });
      if (!(await Sharing.isAvailableAsync())) throw new Error();
      await Sharing.shareAsync(/^(file|data):/.test(uri) ? uri : `file://${uri}`, { mimeType: 'image/jpeg', UTI: 'public.jpeg', dialogTitle: 'Баяраа хуваалцах' });
    } catch {
      toast('Энэ төхөөрөмж дээр хуваалцах боломжгүй байна.', true);
    }
    setBusy(false);
  }
  const done = () => router.dismissTo('/');

  if (!report) return <SafeAreaView style={[s.page, { justifyContent: 'center' }]}>{error ? <Failed text={error} onRetry={load} /> : <Loading />}</SafeAreaView>;
  return (
    <SafeAreaView style={s.page}>
      <View ref={card} collapsable={false} style={s.card}>
        <Animated.View style={[s.ring, { transform: [{ scale: pop }] }]}><Photo src={report.photo} style={s.photo} label={titleOf(report)} /></Animated.View>
        <View style={{ gap: 8 }}>
          <T v="display" c={color.inverse} style={{ textAlign: 'center' }} accessibilityRole="header">{report.name ? `${report.name} гэртээ харилаа!` : 'Эзэндээ очлоо!'}</T>
          <T c={color.onBrand} style={{ textAlign: 'center' }}>{report.kind === 'lost' ? `${awayFor(report.lastSeenAt, report.closedAt)} эзнээсээ хол байсан.` : 'Таны тусламжаар эзэнтэйгээ уулзлаа.'}</T>
          <T v="caption" c={color.onBrand} style={{ textAlign: 'center', marginTop: 12 }}>PetFinder Mongolia</T>
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <Button label="Баяраа хуваалцах" icon="share-2" kind="orange" busy={busy} onPress={share} />
        <Button label="Нүүр рүү" kind="soft" onPress={done} />
      </View>
      {getState().settings.reduceMotion ? null : <Confetti />}
    </SafeAreaView>
  );
}

const BITS: IconName[] = ['paw-print', 'heart', 'bone', 'star'];
function Confetti() {
  const { width, height } = useWindowDimensions();
  const tints = ['#D7A45B', '#FFFFFF', '#93D0B9', '#F59C91'];
  const [bits] = useState(() => Array.from({ length: 26 }, (_, i) => ({ at: new Animated.Value(0), x: Math.random(), size: 14 + Math.random() * 14, drift: (Math.random() - 0.5) * 120, turn: Math.random() * 540 - 270, wait: Math.random() * 900, icon: BITS[i % 4]!, tint: tints[(i * 3) % 4]! })));
  useEffect(() => {
    const run = Animated.parallel(bits.map((b) => Animated.timing(b.at, { toValue: 1, duration: 2600 + b.size * 40, delay: b.wait, easing: Easing.in(Easing.quad), useNativeDriver: Platform.OS !== 'web' })));
    run.start();
    return () => run.stop();
  }, []);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {bits.map((b, i) => (
        <Animated.View key={i} style={{ position: 'absolute', left: b.x * width, top: -40, transform: [
          { translateY: b.at.interpolate({ inputRange: [0, 1], outputRange: [0, height + 80] }) },
          { translateX: b.at.interpolate({ inputRange: [0, 1], outputRange: [0, b.drift] }) },
          { rotate: b.at.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${b.turn}deg`] }) },
        ] }}><Icon name={b.icon} size={b.size} tint={b.tint} /></Animated.View>
      ))}
    </View>
  );
}

const s = themed(() => ({
  page: { flex: 1, backgroundColor: color.brand, padding: 20, gap: 16 },
  card: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28, padding: 20, backgroundColor: color.brand },
  ring: { width: 236, height: 236, borderRadius: 118, padding: 8, backgroundColor: color.orange },
  photo: { flex: 1, borderRadius: 110 },
}));
