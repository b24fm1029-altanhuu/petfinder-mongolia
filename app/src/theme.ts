import { useSyncExternalStore } from 'react';
import { Appearance, Platform, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

// Өнгө, фонт, сүүдэр. Нэг газар өөрчилбөл бүх дэлгэцэд солигдоно.
// brand: товч, картын дэвсгэр. accent: ижил ногоон өнгөтэй бичвэр, дүрс, хүрээ (харанхуйд цайвар болно).
const light = {
  brand: '#153D32',
  accent: '#153D32',
  green: '#4F7A69',
  greenSoft: '#C9D8CF',
  page: '#F7F8F5',
  card: '#FFFFFF',
  mint: '#EEF2ED',
  line: '#E5E9E5',
  off: '#D5DBD6',
  orange: '#D7A45B',
  onOrange: '#202824',
  orangeSoft: '#FAF1E2',
  orangeText: '#7A5216',
  text: '#202824',
  muted: '#46524C',
  hint: '#76817B',
  inverse: '#FFFFFF',
  onBrand: '#C5D3CB',
  red: '#A93226',
  redSoft: '#FBEDEB',
  toast: '#202824',
};
export type Palette = typeof light;

const dark: Palette = {
  brand: '#28614F',
  accent: '#93D0B9',
  green: '#6FA590',
  greenSoft: '#31493F',
  page: '#0F1613',
  card: '#19221E',
  mint: '#22302A',
  line: '#2D3A34',
  off: '#3F4D46',
  orange: '#D7A45B',
  onOrange: '#202824',
  orangeSoft: '#372B19',
  orangeText: '#EDC78B',
  text: '#EEF3EF',
  muted: '#A9B6AF',
  hint: '#83918A',
  inverse: '#FFFFFF',
  onBrand: '#D3E2DA',
  red: '#F59C91',
  redSoft: '#3B211E',
  toast: '#33433C',
};

export type Mode = 'light' | 'dark';
export type ThemeChoice = 'auto' | Mode;

const system = (): Mode => (Appearance.getColorScheme() === 'dark' ? 'dark' : 'light');
let choice: ThemeChoice = 'auto';
let mode: Mode = system();
const listeners = new Set<() => void>();

function apply() {
  const next = choice === 'auto' ? system() : choice;
  if (next === mode) return;
  mode = next;
  listeners.forEach((l) => l());
}
Appearance.addChangeListener(apply);

/** Тохиргооны сонголт. Гар, цонх зэрэг утасны өөрийнх нь хэсгүүд ч дагаж солигдоно. */
export function setTheme(next: ThemeChoice) {
  if (next === choice) return;
  choice = next;
  if (Platform.OS !== 'web') Appearance.setColorScheme(next === 'auto' ? 'unspecified' : next);
  apply();
}

/** Дэлгэц бүр үүнийг дуудна: горим солигдоход дахин зурагдана, бөглөж байсан зүйл нь алга болохгүй. */
export const useTheme = (): Mode => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => mode, () => mode);

/** Одоогийн горимын өнгө. Утгыг нь модулийн хувьсагчид хадгалж болохгүй, зурах үедээ уншина. */
export const color = new Proxy(light, { get: (_, key) => (mode === 'dark' ? dark : light)[key as keyof Palette] });
/** Түгээх зурган зар үргэлж цайвар байна. */
export const paper: Readonly<Palette> = light;

type Styles = Record<string, ViewStyle | TextStyle | ImageStyle>;
/** StyleSheet.create шиг, гэхдээ горим бүрт тусдаа. */
export function themed<S extends Styles>(make: () => S & Styles): S {
  const cache: Partial<Record<Mode, S>> = {};
  return new Proxy({} as S, { get: (_, key) => (cache[mode] ??= make())[key as keyof S] });
}

export const font = {
  regular: 'Inter_400Regular',
  semi: 'Inter_600SemiBold',
  medium: 'Manrope_500Medium',
  heading: 'Manrope_700Bold',
};

export const NAV_HEIGHT = 76;

export const shadow = Platform.select({
  web: { boxShadow: '0 8px 24px rgba(8,28,22,0.14)' },
  default: { shadowColor: '#081C16', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
}) as ViewStyle;
