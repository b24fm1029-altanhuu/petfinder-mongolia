import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Platform, Share, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { Screen } from '../../components/Screen';
import { Button, Card, Empty, Field, Input, Loading, Photo, Row, T, Toggle, toast } from '../../components/ui';
import { formatDate, formatTime, speciesName, titleOf } from '../../lib/format';
import { getReport } from '../../lib/reports';
import { setState, useStore } from '../../lib/store';
import type { Report } from '../../lib/types';
import { paper, themed, useTheme } from '../../theme';

/** Зураг хэлбэртэй зар. Facebook, Messenger зэргээр түгээнэ. Сервер шаардахгүй. */
export default function Poster() {
  useTheme();
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const router = useRouter();
  const poster = useRef<ComponentRef<typeof View>>(null);
  const [report, setReport] = useState<Report | null>();
  const { user } = useStore();
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [showPhone, setShowPhone] = useState(!!user?.phone);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { getReport(id).then(setReport, (e: Error) => { setError(e.message); setReport(null); }); }, [id]);
  if (!report) return <Screen title="Зар түгээх">{report === undefined ? <Loading /> : <Empty icon="circle-alert" title="Зар олдсонгүй" text={error || 'Устсан байж магадгүй.'} />}</Screen>;

  const lost = report.kind === 'lost';
  const contact = report.mine && showPhone ? phone.trim() : '';
  const when = `${formatDate(report.lastSeenAt)}, ${formatTime(report.lastSeenAt)}`;
  const facts = [
    ['Амьтан', [report.name ? report.breed || speciesName[report.species] : speciesName[report.species], report.color.toLowerCase(), report.size.toLowerCase()].filter(Boolean).join(', ')],
    [lost ? 'Сүүлд харагдсан' : 'Олдсон газар', report.place],
    ['Хэзээ', when],
    ['Онцгой шинж', report.description],
    ['Байдал', report.condition],
  ].filter(([, v]) => v) as [string, string][];
  const text = [
    `${lost ? 'АЛГА БОЛСОН' : 'ОЛДСОН АМЬТАН'}: ${titleOf(report)}`,
    ...facts.map(([k, v]) => `${k}: ${v}`), contact && `Утас: ${contact}`,
    !report.approx && `Газрын зураг: https://www.google.com/maps/search/?api=1&query=${report.latitude},${report.longitude}`,
  ].filter(Boolean).join('\n');

  async function shareImage() {
    setBusy(true);
    try {
      const uri = await captureRef(poster, { format: 'jpg', quality: 0.92, result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile' });
      if (!(await Sharing.isAvailableAsync())) throw new Error();
      await Sharing.shareAsync(/^(file|data):/.test(uri) ? uri : `file://${uri}`, // iPhone зам дангаар нь буцаадаг
        { mimeType: 'image/jpeg', UTI: 'public.jpeg', dialogTitle: 'Зар түгээх' });
    } catch {
      toast('Зураг илгээж чадсангүй. «Бичвэрээр илгээх»-ийг дарна уу.');
    }
    setBusy(false);
  }

  return (
    <Screen title={fresh ? 'Зар нийтлэгдлээ' : 'Зар түгээх'} sub={fresh ? 'Одоо бусад хүмүүст харагдаж байна. Группдээ бас илгээгээрэй.' : 'Найзууд, хорооллын группдээ илгээгээрэй'}>
      <View ref={poster} collapsable={false} style={s.poster}>
        <View style={[s.band, { backgroundColor: lost ? paper.red : paper.brand }]}>
          <T v="display" c={paper.inverse} maxFontSizeMultiplier={1} style={{ textAlign: 'center' }}>{lost ? 'АЛГА БОЛСОН' : 'ЭЗНИЙГ НЬ ХАЙЖ БАЙНА'}</T>
        </View>
        <Photo src={report.photo} style={{ width: '100%', aspectRatio: 1.15 }} />
        <View style={{ padding: 18, gap: 10 }}>
          <T v="display" c={paper.text} maxFontSizeMultiplier={1}>{titleOf(report)}</T>
          {facts.map(([k, v]) => (
            <View key={k}><T v="caption" c={paper.muted} maxFontSizeMultiplier={1}>{k}</T><T v="bold" c={paper.text} maxFontSizeMultiplier={1}>{v}</T></View>
          ))}
        </View>
        {contact ? (
          <View style={s.phone}><T v="bold" c={paper.text} maxFontSizeMultiplier={1}>{lost ? 'Харсан бол залгаарай' : 'Таных бол залгаарай'}</T><T v="display" c={paper.text} maxFontSizeMultiplier={1}>{contact}</T></View>
        ) : null}
      </View>
      <Button label="Зургаар илгээх" icon="share-2" busy={busy} onPress={shareImage} />
      <Button label="Бичвэрээр илгээх" icon="message-circle" kind="soft" onPress={() => { Share.share({ message: text }).catch(() => toast('Энэ төхөөрөмж дээр хуваалцах боломжгүй байна.')); }} />
      {report.mine ? <Card>
        <Row><T v="bold" style={{ flex: 1 }}>Утасны дугаар харуулах</T><Toggle label="Утасны дугаар харуулах" on={showPhone} onChange={setShowPhone} /></Row>
        {showPhone ? <Field label="Утас" hint="Зөвхөн илгээх зурган дээр гарна. Апп дотор харагдахгүй."><Input icon="phone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} onBlur={() => setState((st) => ({ user: st.user && { ...st.user, phone: phone.trim() } }))} placeholder="9900 0000" /></Field> : null}
      </Card> : null}
      {report.mine ? <Button label="Төстэй амьтан харах" icon="search" kind="plain" onPress={() => router.push(`/match/${id}`)} /> : null}
      {fresh ? <Button label="Дууссан" kind="plain" onPress={() => router.dismissTo('/')} /> : null}
    </Screen>
  );
}

const s = themed(() => ({
  poster: { backgroundColor: paper.card, borderWidth: 1, borderColor: paper.line, overflow: 'hidden' },
  band: { paddingVertical: 14, paddingHorizontal: 12 },
  phone: { alignItems: 'center', gap: 2, padding: 14, backgroundColor: paper.orange },
}));
