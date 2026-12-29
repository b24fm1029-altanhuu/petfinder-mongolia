import { Children, useEffect, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { photoSource } from '../data/photos';
import { color, font, shadow } from '../theme';
import { ICONS, type IconName } from './icons';

/* ---------- Дүрс, бичвэр, зураг ---------- */

export function Icon({ name, size = 20, tint = color.brand, stroke = 2 }: { name: IconName; size?: number; tint?: string; stroke?: number }) {
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${tint}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name].replace('currentColor', tint)}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} />;
}

const variants = StyleSheet.create({
  display: { fontFamily: font.heading, fontSize: 32, lineHeight: 40, color: color.text },
  h1: { fontFamily: font.heading, fontSize: 26, lineHeight: 34, color: color.text },
  h2: { fontFamily: font.heading, fontSize: 21, lineHeight: 29, color: color.text },
  body: { fontFamily: font.regular, fontSize: 17, lineHeight: 26, color: color.text },
  bold: { fontFamily: font.semi, fontSize: 17, lineHeight: 25, color: color.text },
  small: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: color.muted },
  smallBold: { fontFamily: font.semi, fontSize: 16, lineHeight: 23, color: color.text },
  caption: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.muted },
  captionBold: { fontFamily: font.semi, fontSize: 14, lineHeight: 20, color: color.text },
});

export function T({ v = 'body', c, style, ...rest }: TextProps & { v?: keyof typeof variants; c?: string; style?: StyleProp<TextStyle> }) {
  return <Text maxFontSizeMultiplier={1.25} {...rest} style={[variants[v], c ? { color: c } : null, style]} />;
}

/** Хэмжээг View өгнө: аппад суулгасан зураг өөрийн өндрөө авч, хэт томордог. */
export function Photo({ src, style, label }: { src: string; style: StyleProp<ViewStyle>; label?: string }) {
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: color.mint }, style]}>
      {src ? <Image source={photoSource(src)} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel={label} /> : <View style={[s.center, { flex: 1 }]}><Icon name="paw-print" size={28} tint={color.green} /></View>}
    </View>
  );
}

export const Row = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, style]}>{children}</View>
);

/* ---------- Карт, гарчиг ---------- */

export function Card({ title, right, children, style }: { title?: string; right?: ReactNode; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.card, style]}>
      {title ? <Row><T v="h2" style={{ flex: 1 }}>{title}</T>{right}</Row> : null}
      {children}
    </View>
  );
}

export function SectionTitle({ title, right }: { title: string; right?: ReactNode }) {
  return <Row><T v="h2" style={{ flex: 1 }} accessibilityRole="header">{title}</T>{right}</Row>;
}

export function TextLink({ label, onPress, arrow }: { label: string; onPress: () => void; arrow?: boolean }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={12} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <T v="smallBold" c={color.brand}>{label}</T>
      {arrow ? <Icon name="chevron-right" size={16} /> : null}
    </Pressable>
  );
}

export function IconBox({ name, tone = 'mint', size = 44 }: { name: IconName; tone?: Tone | 'white'; size?: number }) {
  const [bg, fg] = tone === 'white' ? [color.card, color.brand] : tones[tone];
  return <View style={[s.center, { width: size, height: size, borderRadius: 8, backgroundColor: bg }]}><Icon name={name} tint={fg} /></View>;
}

/** Дүрс, гарчиг, тайлбартай мөр. onPress байвал сумтай, дарагдана. */
export function ItemRow({ icon, tone, title, text, onPress, right, plain, on }: {
  icon: IconName; tone?: Tone; title: string; text?: string; onPress?: () => void; right?: ReactNode; plain?: boolean; on?: boolean;
}) {
  const body = (
    <>
      <IconBox name={icon} tone={tone} />
      <View style={{ flex: 1, gap: 2 }}>
        <T v="bold">{title}</T>
        {text ? <T v="caption">{text}</T> : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron-right" tint={color.muted} /> : null)}
    </>
  );
  // Дарагдахгүй мөр энгийн View байна. Эс бөгөөс доторх товч нь дэлгэц уншигчид харагдахгүй.
  if (!onPress) return <View style={[s.item, plain && s.itemPlain, on && { borderColor: color.brand }]}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.item, plain && s.itemPlain, (pressed || on) && { borderColor: color.brand }]}>{body}</Pressable>
  );
}

export function StatTile({ icon, value, label, onPress }: { icon: IconName; value: string; label: string; onPress?: () => void }) {
  return (
    <Pressable disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} style={s.stat}>
      <Icon name={icon} />
      <T v="h2" numberOfLines={1} adjustsFontSizeToFit>{value}</T>
      <T v="caption">{label}</T>
    </Pressable>
  );
}

/* ---------- Товч ---------- */

export function Button({ label, icon, kind = 'primary', onPress, busy, disabled, style }: {
  label: string; icon?: IconName; kind?: 'primary' | 'orange' | 'soft' | 'plain' | 'outline';
  onPress: () => void; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const tint = kind === 'primary' ? color.inverse : kind === 'orange' || kind === 'outline' ? color.text : color.brand;
  const off = busy || disabled;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!off, busy: !!busy }} disabled={off} onPress={onPress}
      style={({ pressed }) => [s.button, s[kind], (pressed || off) && { opacity: 0.65 }, style]}>
      {busy ? <ActivityIndicator color={tint} /> : icon ? <Icon name={icon} tint={tint} /> : null}
      <T v="bold" c={tint} style={{ flexShrink: 1 }}>{label}</T>
    </Pressable>
  );
}

export function IconButton({ name, label, onPress, dot }: { name: IconName; label: string; onPress: () => void; dot?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [s.iconButton, pressed && { backgroundColor: color.mint }]}>
      <Icon name={name} tint={color.text} />
      {dot ? <View style={s.dot} /> : null}
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} disabled={!onPress} onPress={onPress}
      style={[s.chip, on && { backgroundColor: color.brand, borderColor: color.brand }]}>
      <T v="smallBold" c={on ? color.inverse : color.text}>{label}</T>
    </Pressable>
  );
}

/** Нэг сонголттой товчлууруудын эгнээ. */
export function Chips<V extends string>({ options, value, onChange }: { options: readonly (V | readonly [V, string])[]; value: V | readonly V[]; onChange: (v: V) => void }) {
  return (
    <View style={s.wrap}>
      {options.map((o) => {
        const [key, label] = typeof o === 'string' ? [o, o] : o;
        return <Chip key={key} label={label} on={Array.isArray(value) ? value.includes(key) : value === key} onPress={() => onChange(key)} />;
      })}
    </View>
  );
}

/** Хоёр талтай сэлгүүр. */
export function Segments<V extends string>({ options, value, onChange }: { options: readonly (readonly [V, string])[]; value: V; onChange: (v: V) => void }) {
  return (
    <View style={s.segments}>
      {options.map(([key, label]) => (
        <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: value === key }} onPress={() => onChange(key)} style={[s.segment, value === key && { backgroundColor: color.brand }]}>
          <T v="bold" c={value === key ? color.inverse : color.text}>{label}</T>
        </Pressable>
      ))}
    </View>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} aria-checked={on} hitSlop={6} onPress={() => onChange(!on)}
      style={[s.toggle, { backgroundColor: on ? color.brand : '#E2E6E2', alignItems: on ? 'flex-end' : 'flex-start' }]}>
      <View style={s.knob} />
    </Pressable>
  );
}

/* ---------- Шошго, тэмдэглэл ---------- */

export type Tone = 'mint' | 'orange' | 'red';
const tones: Record<Tone, [string, string]> = {
  mint: [color.mint, color.brand], orange: [color.orangeSoft, color.orangeText], red: [color.redSoft, color.red],
};

export function Badge({ label, tone = 'mint', center }: { label: string; tone?: Tone; center?: boolean }) {
  const [bg, fg] = tones[tone];
  return <View style={[s.badge, { backgroundColor: bg }, center && { alignSelf: 'center' }]}><T v="captionBold" c={fg}>{label}</T></View>;
}

export function Note({ icon = 'info', children, tone = 'mint', right }: { icon?: IconName; children: ReactNode; tone?: Tone; right?: ReactNode }) {
  const [bg, fg] = tones[tone];
  return (
    <View style={[s.note, { backgroundColor: bg }]}>
      <Icon name={icon} tint={fg} />
      <T v="small" c={tone === 'mint' ? color.brand : fg} style={{ flex: 1 }}>{children}</T>
      {right}
    </View>
  );
}

export function Empty({ icon, title, text, children }: { icon: IconName; title: string; text: string; children?: ReactNode }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 32 }}>
      <IconBox name={icon} size={52} />
      <T v="bold" style={{ textAlign: 'center' }}>{title}</T>
      <T v="small" style={{ textAlign: 'center' }}>{text}</T>
      {children}
    </Card>
  );
}

/** Ачаалж чадаагүй үед: шалтгаан, дахин оролдох товч. */
export const Failed = ({ text, onRetry }: { text: string; onRetry: () => void }) => (
  <Empty icon="circle-alert" title="Ачаалж чадсангүй" text={text}><Button label="Дахин оролдох" icon="refresh-cw" kind="soft" onPress={onRetry} /></Empty>
);

export const Loading = () => <ActivityIndicator color={color.brand} style={{ marginVertical: 40 }} />;

/** Гарчиг, зааглагч зураастай жагсаалтын карт. */
export function ListCard({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <View style={[s.card, { padding: 0, gap: 0 }]}>
      <Row style={{ paddingHorizontal: 20, paddingVertical: 16 }}><T v="h2" style={{ flex: 1 }}>{title}</T>{right}</Row>
      {Children.toArray(children).map((child, i) => <View key={i} style={s.listItem}>{child}</View>)}
    </View>
  );
}

/** Ногоон дэвсгэртэй том карт. right: дүрс нь баруун талд, шар өнгөтэй. */
export function Banner({ title, text, icon, action, right }: { title: string; text: string; icon: IconName; action?: ReactNode; right?: boolean }) {
  if (right) {
    return (
      <View style={[s.banner, { padding: 24, flexDirection: 'row', alignItems: 'center' }]}>
        <View style={{ flex: 1, gap: 8 }}>
          <T v="h1" c={color.inverse}>{title}</T>
          <T v="small" c={color.onBrand}>{text}</T>
        </View>
        <View style={{ width: 88, alignItems: 'center' }}><Icon name={icon} size={44} stroke={1.3} tint={color.orange} /></View>
      </View>
    );
  }
  return (
    <View style={s.banner}>
      <Row style={{ gap: 16 }}>
        <View style={{ width: 40, alignItems: 'center' }}><Icon name={icon} size={30} tint={color.inverse} /></View>
        <View style={{ flex: 1, gap: 4 }}>
          <T v="h2" c={color.inverse}>{title}</T>
          <T v="small" c={color.onBrand}>{text}</T>
        </View>
      </Row>
      {action}
    </View>
  );
}

/* ---------- Маягт ---------- */

export function Field({ label, error, hint, optional, children }: { label: string; error?: string; hint?: string; optional?: boolean; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <T v="smallBold">{label}{optional ? <T v="small"> (заавал биш)</T> : null}</T>
      {children}
      {error ? <T v="small" c={color.red}>{error}</T> : hint ? <T v="caption">{hint}</T> : null}
    </View>
  );
}

export function Input({ icon, bad, right, style, ...rest }: TextInputProps & { icon?: IconName; bad?: boolean; right?: ReactNode; ref?: Ref<ComponentRef<typeof TextInput>> }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={[s.input, focus && { borderColor: color.brand, borderWidth: 2, paddingHorizontal: 15 }, bad && { borderColor: color.red }]}>
      {icon ? <Icon name={icon} tint={color.muted} /> : null}
      <TextInput placeholderTextColor="#76817B" {...rest}
        onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }} onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
        style={[s.inputText, rest.multiline && { minHeight: 84, paddingTop: 14, textAlignVertical: 'top' }, style]} />
      {right}
    </View>
  );
}

/** Талбар шиг харагдах боловч дарахад цонх нээдэг товч. */
export function FieldButton({ icon, text, onPress, chevron, label }: { icon?: IconName; text: string; onPress: () => void; chevron?: boolean; label?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.input}>
      {icon ? <Icon name={icon} tint={color.muted} /> : null}
      <T style={{ flex: 1 }} numberOfLines={1}>{text}</T>
      {chevron ? <Icon name="chevron-down" tint={color.muted} /> : null}
    </Pressable>
  );
}

export function Select<V extends string>({ options, value, onChange, title }: { options: readonly (readonly [V, string])[]; value: V; onChange: (v: V) => void; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <FieldButton label={title} text={options.find(([k]) => k === value)?.[1] ?? 'Сонгох'} chevron onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} title={title}>
        {options.map(([k, label]) => (
          <Pressable key={k} accessibilityRole="button" onPress={() => { onChange(k); setOpen(false); }} style={[s.option, k === value && { backgroundColor: color.mint }]}>
            <T v={k === value ? 'bold' : 'body'} style={{ flex: 1 }}>{label}</T>
            {k === value ? <Icon name="check" /> : null}
          </Pressable>
        ))}
      </Sheet>
    </>
  );
}

export function SearchBar({ value, onChange, placeholder, onFilter }: { value: string; onChange: (t: string) => void; placeholder: string; onFilter: () => void }) {
  return (
    <View style={[s.input, { paddingRight: 8 }]}>
      <Icon name="search" tint={color.muted} />
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={color.muted} accessibilityLabel={placeholder}
        returnKeyType="search" style={s.inputText} />
      <Pressable accessibilityRole="button" accessibilityLabel="Шүүлтүүр" onPress={onFilter} hitSlop={6} style={[s.center, s.filter]}>
        <Icon name="sliders-horizontal" size={18} />
      </Pressable>
    </View>
  );
}

/* ---------- Доороос гарч ирэх цонх ---------- */

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable accessibilityLabel="Хаах" onPress={onClose} style={s.backdrop} />
        <View style={[s.sheet, { paddingBottom: bottom + 20 }]}>
          <Row><T v="h2" style={{ flex: 1 }}>{title}</T><IconButton name="x" label="Цонх хаах" onPress={onClose} /></Row>
          <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
      {open ? <ToastHost /> : null}
    </Modal>
  );
}

/* ---------- Түр мэдэгдэл ---------- */

const hosts = new Set<(t: { text: string; bad?: boolean }) => void>();
/** Дэлгэцийн дээд талд түр бичвэр харуулна. Нээлттэй цонхны (Sheet) дээр ч гарна. */
export const toast = (text: string, bad?: boolean) => hosts.forEach((show) => show({ text, bad }));

export function ToastHost() {
  const [{ text, bad }, setText] = useState<{ text: string; bad?: boolean }>({ text: '' });
  const { top } = useSafeAreaInsets();
  useEffect(() => { hosts.add(setText); return () => { hosts.delete(setText); }; }, []);
  useEffect(() => {
    if (!text) return;
    const timer = setTimeout(() => setText({ text: '' }), 3800);
    return () => clearTimeout(timer);
  }, [text]);
  if (!text) return null;
  return (
    <View pointerEvents="none" style={[s.toast, { top: top + 12 }]} accessibilityLiveRegion="polite">
      <Icon name={bad ? 'circle-alert' : 'circle-check'} tint={color.orange} />
      <T v="smallBold" c={color.inverse} style={{ flex: 1 }}>{text}</T>
    </View>
  );
}

const s = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { backgroundColor: color.card, borderWidth: 1, borderColor: color.line, borderRadius: 14, padding: 20, gap: 16 },
  listItem: { paddingHorizontal: 20, paddingVertical: 14, borderTopWidth: 1, borderColor: color.line },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1, borderColor: color.line, borderRadius: 12, backgroundColor: color.card },
  itemPlain: { padding: 0, borderWidth: 0 },
  stat: { flex: 1, backgroundColor: color.card, borderWidth: 1, borderColor: color.line, borderRadius: 12, padding: 16, gap: 8 },
  button: { minHeight: 56, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: color.brand },
  orange: { backgroundColor: color.orange },
  soft: { backgroundColor: color.mint },
  plain: { backgroundColor: 'transparent' },
  outline: { backgroundColor: color.card, borderWidth: 1, borderColor: color.line, borderRadius: 14 },
  iconButton: { width: 48, height: 48, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', right: 10, top: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: color.orange },
  chip: { minHeight: 46, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: color.line, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' },
  segments: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 14, backgroundColor: color.card, borderWidth: 1, borderColor: color.line },
  segment: { flex: 1, minHeight: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  toggle: { width: 52, height: 32, borderRadius: 16, padding: 4 },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: color.card },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 10 },
  banner: { backgroundColor: color.brand, borderRadius: 14, padding: 20, gap: 16 },
  input: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: color.line, borderRadius: 10, backgroundColor: color.card, paddingHorizontal: 16 },
  inputText: { flex: 1, minWidth: 0, minHeight: 48, fontFamily: font.regular, fontSize: 17, color: color.text, outlineStyle: 'none' } as unknown as TextStyle,
  filter: { width: 36, height: 36, borderRadius: 8, backgroundColor: color.mint },
  option: { minHeight: 54, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, borderRadius: 8 },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(16,34,28,0.45)' },
  sheet: { marginTop: 'auto', backgroundColor: color.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, gap: 12, maxHeight: '88%' },
  toast: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, borderRadius: 12, backgroundColor: color.text, ...(shadow as object) },
});
