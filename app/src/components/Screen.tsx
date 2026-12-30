import { useRouter } from 'expo-router';
import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInbox } from '../lib/chats';
import { useGate } from '../lib/guest';
import { useNotifs } from '../lib/notifs';
import { color, font, NAV_HEIGHT, shadow, themed } from '../theme';
import type { IconName } from './icons';
import { Icon, IconButton, Row, T } from './ui';

export type TabName = 'home' | 'find' | 'chats' | 'pets' | 'more';

const TABS: { name: TabName; path: '/' | '/find' | '/chats' | '/pets' | '/more'; icon: IconName; label: string }[] = [
  { name: 'home', path: '/', icon: 'house', label: 'Нүүр' },
  { name: 'find', path: '/find', icon: 'search', label: 'Хайх' },
  { name: 'chats', path: '/chats', icon: 'message-circle', label: 'Чат' },
  { name: 'pets', path: '/pets', icon: 'paw-print', label: 'Амьтад' },
  { name: 'more', path: '/more', icon: 'menu', label: 'Бусад' },
];

/** Доод хөвөгч цэс. Дотоод хуудаснаас дарахад үндсэн таб руу буцаана. */
export function BottomNav({ active }: { active: TabName }) {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const unread = (useInbox().chats ?? []).some((c) => c.unread > 0);
  const { signedIn, go } = useGate();
  const press = (t: (typeof TABS)[number]) => {
    if (!signedIn && (t.name === 'chats' || t.name === 'pets')) return go(t.path, t.name);
    if (router.canDismiss()) router.dismissTo(t.path); else router.navigate(t.path);
  };
  return (
    <View style={[s.nav, { bottom: Math.max(bottom - 8, 16) }]} accessibilityRole="tablist">
      {TABS.map((t) => {
        const on = t.name === active;
        return (
          <Pressable key={t.name} accessibilityRole="tab" accessibilityLabel={t.name === 'chats' && unread ? 'Чат, шинэ мессежтэй' : t.label} accessibilityState={{ selected: on }}
            onPress={() => press(t)} style={[s.tab, on && { backgroundColor: color.mint }]}>
            <View>
              <Icon name={t.icon} size={24} tint={on ? color.accent : color.muted} />
              {t.name === 'chats' && unread ? <View style={s.dot} /> : null}
            </View>
            <T v="caption" c={on ? color.accent : color.muted} numberOfLines={1} maxFontSizeMultiplier={1}
              style={{ fontFamily: on ? font.semi : font.regular, fontSize: 13, lineHeight: 17 }}>{t.label}</T>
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

export function Header({ title, sub, back, action }: { title: string; sub?: string; back?: boolean; action?: Action | null }) {
  const router = useRouter();
  const goBack = useBack();
  const unread = useNotifs().some((n) => n.isNew);
  const { signedIn } = useGate();
  const right: Action | null = action === undefined && !back
    ? !signedIn ? { icon: 'user', label: 'Нэвтрэх', onPress: () => router.push('/register') } : { icon: 'bell', label: 'Мэдэгдэл', onPress: () => router.push('/notifications'), dot: unread }
    : action ?? null;
  return (
    <Row style={{ gap: 8, minHeight: 56 }}>
      {back ? <IconButton name="chevron-left" label="Буцах" onPress={goBack} /> : null}
      <View style={{ flex: 1, gap: 4, marginLeft: back ? 8 : 0 }}>
        <T v="h1" accessibilityRole="header">{title}</T>
        {sub ? <T v="small">{sub}</T> : null}
      </View>
      {right ? <IconButton name={right.icon} label={right.label} onPress={right.onPress} dot={right.dot} /> : null}
    </Row>
  );
}

/** Бүх дэлгэцийн хүрээ: гарчиг, гүйлгэх хэсэг, доод цэс. */
export function Screen({ children, tab, root, onRefresh, footer, scrollRef, ...header }: {
  children: ReactNode; tab?: TabName; root?: boolean; onRefresh?: () => unknown; footer?: ReactNode;
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>; title?: string; sub?: string; back?: boolean; action?: Action | null;
}) {
  const { top, bottom } = useSafeAreaInsets();
  const { title, back = !root, ...rest } = header;
  const [refreshing, setRefreshing] = useState(false);
  async function refresh() {
    setRefreshing(true);
    await onRefresh?.();
    setRefreshing(false);
  }
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.accent} /> : undefined}
        contentContainerStyle={{ padding: 20, paddingTop: top + 8, gap: 20, paddingBottom: tab ? NAV_HEIGHT + Math.max(bottom, 24) + 32 : bottom + 32 }}>
        {title ? <Header title={title} back={back} {...rest} /> : null}
        {children}
      </ScrollView>
      {footer}
      {tab ? <BottomNav active={tab} /> : null}
    </KeyboardAvoidingView>
  );
}

const s = themed(() => ({
  nav: { position: 'absolute', left: 16, right: 16, height: NAV_HEIGHT, flexDirection: 'row', padding: 8, borderRadius: 14, backgroundColor: color.card, borderWidth: 1, borderColor: color.line, ...(shadow as object) },
  dot: { position: 'absolute', right: -5, top: -3, width: 11, height: 11, borderRadius: 6, borderWidth: 2, borderColor: color.card, backgroundColor: color.orange },
  tab: { flex: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 4 },
}));
