import { Image, Pressable, StyleSheet, View } from 'react-native';
import { formatKm, speciesName, timeAgo, titleOf } from '../lib/format';
import type { Report } from '../lib/types';
import { color } from '../theme';
import { Icon, SampleBadge, StatusBadge, T } from './ui';

export function PetRow({ report, onPress }: { report: Report; onPress: () => void }) {
  const where = [report.place, report.distanceKm != null && formatKm(report.distanceKm), timeAgo(report.lastSeenAt)];
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [s.row, pressed && { borderColor: color.brand }]}>
      <Image source={report.photo} style={s.photo} resizeMode="cover" />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <StatusBadge status={report.status} />
          {report.sample ? <SampleBadge /> : null}
        </View>
        <T v="bold" numberOfLines={1}>{titleOf(report)}</T>
        <T v="small" numberOfLines={1}>{speciesName[report.species]} · {report.description}</T>
        <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
          <Icon name="map-pin" size={14} tint={color.muted} />
          <T v="caption" style={{ flex: 1 }} numberOfLines={1}>{where.filter(Boolean).join(' · ')}</T>
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 16, alignItems: 'center', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  photo: { width: 88, height: 88, borderRadius: 16, backgroundColor: color.mint },
});
