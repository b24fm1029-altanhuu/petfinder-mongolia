import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Empty, Icon, IconButton, Note, SampleBadge, StatusBadge, T } from '../../components/ui';
import { formatDate, speciesName, timeAgo, titleOf } from '../../lib/format';
import { getReport, markFound } from '../../lib/reports';
import type { Report } from '../../lib/types';
import { color } from '../../theme';

export default function PetScreen() {
  const { id, created } = useLocalSearchParams<{ id: string; created?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [report, setReport] = useState<Report | null | undefined>();
  const [error, setError] = useState('');
  const [step, setStep] = useState<'' | 'confirm' | 'saving' | 'done'>('');

  const load = useCallback(() => {
    setError('');
    setReport(undefined);
    getReport(id).then(setReport, (e: Error) => setError(e.message));
  }, [id]);
  useEffect(load, [load]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  async function confirmFound() {
    setStep('saving');
    setError('');
    try {
      setReport(await markFound(id));
      setStep('done');
    } catch (e) {
      setError((e as Error).message);
      setStep('');
    }
  }

  if (!report) {
    return (
      <View style={{ padding: 20, paddingTop: insets.top + 16, gap: 16 }}>
        <IconButton name="chevron-left" label="Буцах" onPress={back} />
        {error ? (
          <>
            <Note icon="circle-alert" tone="red">{error}</Note>
            <Button label="Дахин оролдох" icon="refresh-cw" kind="soft" onPress={load} />
          </>
        ) : report === null ? (
          <Empty icon="search" title="Зар олдсонгүй" text="Устгагдсан байж магадгүй." />
        ) : (
          <ActivityIndicator color={color.brand} style={{ marginTop: 40 }} />
        )}
      </View>
    );
  }

  const title = titleOf(report);
  const lost = report.status === 'lost';
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${report.latitude},${report.longitude}`;
  const share = () => {
    const lines = [
      `${lost ? 'ТӨӨРСӨН' : 'ОЛДСОН'}: ${title} (${speciesName[report.species].toLowerCase()})`,
      report.description,
      `Сүүлд харагдсан: ${[report.place, formatDate(new Date(report.lastSeenAt))].filter(Boolean).join(', ')}`,
      mapUrl,
    ];
    Share.share({ message: lines.join('\n') }).catch(() => {});
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24, gap: 16 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <IconButton name="chevron-left" label="Буцах" onPress={back} />
        <View style={{ flex: 1 }}>
          <T v="h1" accessibilityRole="header" numberOfLines={1}>{title}</T>
          <T v="small">{speciesName[report.species]}</T>
        </View>
        {report.sample ? null : <IconButton name="share-2" label="Хуваалцах" onPress={share} />}
      </View>

      {created && step === '' && lost ? <Note icon="circle-check">Зар хадгалагдлаа. «Миний зар» хэсгээс хэзээ ч нээж болно.</Note> : null}
      {step === 'done' ? <Note icon="circle-check">{title} олдсонд баяртай байна!</Note> : null}

      {/* Хэмжээг View өгнө: аппад суулгасан зураг өөрийн өндрөө авч, хэт томордог. */}
      <View style={{ aspectRatio: 1.16, borderRadius: 20, overflow: 'hidden', backgroundColor: color.mint }}>
        <Image source={report.photo} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel={`${title}, зураг`} />
      </View>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T v="h2" style={{ flex: 1 }}>Тодорхойлолт</T>
          {report.sample ? <SampleBadge /> : null}
          <StatusBadge status={report.status} />
        </View>
        <T style={{ color: color.muted }}>{report.description}</T>
      </Card>

      <Card>
        <T v="h2">Сүүлд харагдсан</T>
        {report.place ? <Line icon="map-pin" text={report.place} /> : null}
        <Line icon="calendar" text={`${formatDate(new Date(report.lastSeenAt))}, ${timeAgo(report.lastSeenAt)}`} />
        {report.foundAt ? <Line icon="circle-check" text={`Олдсон: ${formatDate(new Date(report.foundAt))}`} /> : null}
        <Button label="Газрын зураг дээр харах" icon="map" kind="soft" onPress={() => Linking.openURL(mapUrl).catch(() => {})} />
      </Card>

      {error ? <Note icon="circle-alert" tone="red">{error}</Note> : null}

      {report.mine && lost ? (
        step === 'confirm' || step === 'saving' ? (
          <Card>
            <T v="h2">Амьтан чинь олдсон уу?</T>
            <T v="small">Зар «Олдсон» болж, төөрсөн амьтдын жагсаалтаас хасагдана.</T>
            <Button label="Тийм, олдсон" icon="circle-check" busy={step === 'saving'} onPress={confirmFound} />
            <Button label="Болих" kind="plain" disabled={step === 'saving'} onPress={() => setStep('')} />
          </Card>
        ) : (
          <Button label="Олдсон гэж тэмдэглэх" icon="circle-check" onPress={() => setStep('confirm')} />
        )
      ) : null}
      {!report.mine && lost ? (
        <Note>{report.sample
          ? 'Энэ бол жишээ зар. Эзэнтэй чатаар холбогдох хэсэг дараагийн хувилбарт орно.'
          : 'Эзэнтэй чатаар холбогдох хэсэг дараагийн хувилбарт орно.'}</Note>
      ) : null}
    </ScrollView>
  );
}

function Line({ icon, text }: { icon: 'map-pin' | 'calendar' | 'circle-check'; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
      <Icon name={icon} size={18} tint={color.brand} />
      <T v="small" style={{ color: color.text, flex: 1 }}>{text}</T>
    </View>
  );
}
