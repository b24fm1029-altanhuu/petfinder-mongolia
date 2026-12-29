import { useRouter } from 'expo-router';
import { type ComponentRef, type ReactNode, type Ref } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNotifs } from '../lib/notifs';
import { color, font, NAV_HEIGHT, shadow } from '../theme';
import type { IconName } from './icons';
import { Icon, IconButton, Row, T } from './ui';

export type TabName = 'home' | 'find' | 'food' | 'health' | 'pets';

const TABS: { name: TabName; path: '/' | '/find' | '/food' | '/health' | '/pets'; icon: IconName; label: string }[] = [
  { name: 'home', path: '/', icon: 'house', label: 'Нүүр' },
  { name: 'find', path: '/find', icon: 'search', label: 'Хайх' },
  { name: 'food', path: '/food', icon: 'utensils', label: 'Хоол' },
  { name: 'health', path: '/health', icon: 'heart-pulse', label: 'Эрүүл мэнд' },
  { name: 'pets', path: '/pets', icon: 'paw-print', label: 'Амьтан' },
];

/** Доод хөвөгч цэс. Дотоод хуудаснаас дарахад үндсэн таб руу буцаана. */
export function BottomNav({ active }: { active: TabName | 'none' }) {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[s.nav, { bottom: Math.max(bottom - 8, 16) }]} accessibilityRole="tablist">
      {TABS.map((t) => {
        const on = t.name === active;
        return (
          <Pressable key={t.name} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{ selected: on }}
            onPress={() => (router.canDismiss() ? router.dismissTo(t.path) : router.navigate(t.path))} style={[s.tab, on && { backgroundColor: color.mint }]}>
            <Icon name={t.icon} size={22} tint={on ? color.brand : color.muted} />
            <T v="caption" c={on ? color.brand : color.muted} numberOfLines={1} maxFontSizeMultiplier={1}
              style={{ fontFamily: on ? font.heading : font.medium, fontSize: 11.5, letterSpacing: -0.3 }}>{t.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

type Action = { icon: IconName; label: string; onPress: () => void; dot?: boolean };

export function useBack() {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace('/'));
}

export function Header({ title, sub, back, action, onTitle }: { title: string; sub?: string; back?: boolean; action?: Action | null; onTitle?: () => void }) {
  const router = useRouter();
  const goBack = useBack();
  const unread = useNotifs().some((n) => n.isNew);
  const right: Action | null = action === undefined
    ? { icon: 'bell', label: 'Мэдэгдэл', onPress: () => router.push('/notifications'), dot: unread }
    : action;
  return (
    <Row style={{ gap: 8, minHeight: 56 }}>
      {back ? <IconButton name="chevron-left" label="Буцах" onPress={goBack} /> : null}
      <View style={{ flex: 1, gap: 4, marginLeft: back ? 8 : 0 }}>
        {onTitle ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Миний профайл" onPress={onTitle} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <T v="h1" numberOfLines={1} style={{ flexShrink: 1 }}>{title}</T><Icon name="chevron-right" tint={color.muted} />
          </Pressable>
        ) : <T v="h1" accessibilityRole="header">{title}</T>}
        {sub ? <T v="small">{sub}</T> : null}
      </View>
      {right ? <IconButton name={right.icon} label={right.label} onPress={right.onPress} dot={right.dot} /> : null}
    </Row>
  );
}

/** Бүх дэлгэцийн хүрээ: гарчиг, гүйлгэх хэсэг, доод цэс. */
export function Screen({ children, tab, root, onRefresh, footer, scrollRef, ...header }: {
  children: ReactNode; tab?: TabName | 'none'; root?: boolean; onRefresh?: () => void; footer?: ReactNode;
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>; title?: string; sub?: string; back?: boolean; action?: Action | null; onTitle?: () => void;
}) {
  const { top, bottom } = useSafeAreaInsets();
  const { title, back = !root, ...rest } = header;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        refreshControl={onRefresh ? <RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={color.brand} /> : undefined}
        contentContainerStyle={{ padding: 20, paddingTop: top + 8, gap: 20, paddingBottom: tab ? NAV_HEIGHT + Math.max(bottom, 24) + 32 : bottom + 32 }}>
        {title ? <Header title={title} back={back} {...rest} /> : null}
        {children}
      </ScrollView>
      {footer}
      {tab ? <BottomNav active={tab} /> : null}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  nav: { position: 'absolute', left: 16, right: 16, height: NAV_HEIGHT, flexDirection: 'row', padding: 8, borderRadius: 14, backgroundColor: color.card, borderWidth: 1, borderColor: color.line, ...(shadow as object) },
  tab: { flex: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
