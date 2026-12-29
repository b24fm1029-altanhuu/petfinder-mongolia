import { type ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { statusName } from '../lib/format';
import type { Status } from '../lib/types';
import { color, font } from '../theme';
import { ICONS, type IconName } from './icons';

export function Icon({ name, size = 20, tint = color.text }: { name: IconName; size?: number; tint?: string }) {
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${tint}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} />;
}

const variants = StyleSheet.create({
  h1: { fontFamily: font.heading, fontSize: 24, lineHeight: 31, letterSpacing: -0.3, color: color.text },
  h2: { fontFamily: font.heading, fontSize: 20, lineHeight: 27, letterSpacing: -0.2, color: color.text },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: color.text },
  bold: { fontFamily: font.semi, fontSize: 16, lineHeight: 24, color: color.text },
  small: { fontFamily: font.regular, fontSize: 14, lineHeight: 21, color: color.muted },
  smallBold: { fontFamily: font.semi, fontSize: 14, lineHeight: 20, color: color.text },
  caption: { fontFamily: font.regular, fontSize: 12, lineHeight: 17, color: color.muted },
  captionBold: { fontFamily: font.semi, fontSize: 12, lineHeight: 17, color: color.text },
});

export function T({ v = 'body', style, ...rest }: TextProps & { v?: keyof typeof variants; style?: StyleProp<TextStyle> }) {
  return <Text {...rest} style={[variants[v], style]} />;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Button({ label, icon, kind = 'primary', onPress, busy, disabled }: {
  label: string; icon?: IconName; kind?: 'primary' | 'orange' | 'soft' | 'plain';
  onPress: () => void; busy?: boolean; disabled?: boolean;
}) {
  const tint = kind === 'primary' ? color.inverse : kind === 'orange' ? color.text : color.brand;
  const off = busy || disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [s.button, s[kind], (pressed || off) && { opacity: 0.65 }]}>
      {busy ? <ActivityIndicator color={tint} /> : icon ? <Icon name={icon} tint={tint} /> : null}
      <T v="bold" style={{ color: tint, flexShrink: 1 }}>{label}</T>
    </Pressable>
  );
}

export function IconButton({ name, label, onPress }: { name: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [s.iconButton, pressed && { backgroundColor: color.mint }]}>
      <Icon name={name} />
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress}
      style={[s.chip, on && { backgroundColor: color.brand, borderColor: color.brand }]}>
      <T v="smallBold" style={on && { color: color.inverse }}>{label}</T>
    </Pressable>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  const lost = status === 'lost';
  return (
    <View style={[s.badge, { backgroundColor: lost ? color.orangeSoft : color.mint }]}>
      <T v="captionBold" style={{ color: lost ? color.orangeText : color.brand }}>{statusName[status]}</T>
    </View>
  );
}

export function SampleBadge() {
  return (
    <View style={[s.badge, { borderWidth: 1, borderColor: color.line, paddingVertical: 3 }]}>
      <T v="caption">Жишээ</T>
    </View>
  );
}

export function Note({ icon = 'info', children, tone = 'mint' }: { icon?: IconName; children: ReactNode; tone?: 'mint' | 'orange' | 'red' }) {
  const [bg, fg] = {
    mint: [color.mint, color.brand], orange: [color.orangeSoft, color.orangeText], red: [color.redSoft, color.red],
  }[tone];
  return (
    <View style={[s.note, { backgroundColor: bg }]}>
      <Icon name={icon} size={18} tint={fg} />
      <T v="small" style={{ color: fg, flex: 1 }}>{children}</T>
    </View>
  );
}

export function Field({ label, error, optional, children }: { label: string; error?: string; optional?: boolean; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <T v="smallBold">{label}{optional ? <T v="small"> (заавал биш)</T> : null}</T>
      {children}
      {error ? <T v="small" style={{ color: color.red }}>{error}</T> : null}
    </View>
  );
}

export function Input({ bad, style, ...rest }: TextInputProps & { bad?: boolean }) {
  return (
    <TextInput
      placeholderTextColor="#7C8781"
      {...rest}
      style={[s.input, bad && { borderColor: color.red }, rest.multiline && s.multiline, style]}
    />
  );
}

export function Empty({ icon, title, text, children }: { icon: IconName; title: string; text: string; children?: ReactNode }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 32 }}>
      <View style={s.emptyIcon}><Icon name={icon} size={24} tint={color.brand} /></View>
      <T v="bold" style={{ textAlign: 'center' }}>{title}</T>
      <T v="small" style={{ textAlign: 'center' }}>{text}</T>
      {children}
    </Card>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: color.card, borderWidth: 1, borderColor: color.line, borderRadius: 12, padding: 20, gap: 12 },
  button: { minHeight: 52, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: color.brand },
  orange: { backgroundColor: color.orange },
  soft: { backgroundColor: color.mint },
  plain: { backgroundColor: 'transparent' },
  iconButton: { width: 48, height: 48, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 40, paddingHorizontal: 13, borderRadius: 8, borderWidth: 1, borderColor: color.line, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  note: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 10 },
  input: { minHeight: 52, borderWidth: 1, borderColor: color.line, borderRadius: 10, backgroundColor: color.card, paddingHorizontal: 14, fontFamily: font.regular, fontSize: 16, color: color.text },
  multiline: { minHeight: 104, paddingTop: 14, paddingBottom: 14, textAlignVertical: 'top' },
  emptyIcon: { width: 52, height: 52, borderRadius: 14, backgroundColor: color.mint, alignItems: 'center', justifyContent: 'center' },
});
