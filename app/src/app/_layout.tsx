import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { useFonts } from 'expo-font';
import { type Href, Stack, useGlobalSearchParams, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Logo } from '../components/Logo';
import { Icon, T, ToastHost } from '../components/ui';
import { useInboxSync } from '../lib/chats';
import { configured } from '../lib/config';
import { AUTH, isGuest, openToGuests, restoreGuest, setGuest } from '../lib/guest';
import { syncReminders } from '../lib/reminders';
import { restoreSession } from '../lib/session';
import { useStore } from '../lib/store';
import { color, setTheme, themed, useTheme } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Layout() {
  const [fonts, fontError] = useFonts({ Inter_400Regular, Inter_600SemiBold, Manrope_500Medium, Manrope_700Bold });
  const [restored, setRestored] = useState(false);
  const { user, settings, pets } = useStore();
  const router = useRouter();
  const segments = useSegments();
  const mode = useTheme();
  useLayoutEffect(() => setTheme(settings.theme), [settings.theme]);
  const ready = restored && (fonts || !!fontError);
  const signedIn = !!user;

  useEffect(() => { Promise.all([restoreSession().catch(() => {}), restoreGuest().catch(() => {})]).then(() => setRestored(true)); }, []);
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  useEffect(() => { if (ready) syncReminders().catch(() => {}); }, [ready, pets, settings]);
  useInboxSync(signedIn);

  // Бүртгэлгүй бол танилцуулга руу, нэвтэрсэн бол нүүр рүү.
  const { pet, next, why } = useGlobalSearchParams<{ pet?: string; next?: string; why?: string }>();
  const onAuth = AUTH.includes(segments[0] ?? '');
  const open = openToGuests(segments);
  const shared = typeof pet === 'string' && /^[0-9a-f-]{36}$/i.test(pet) ? pet : '';
  const was = useRef(false);
  useEffect(() => {
    if (!ready || !configured) return;
    const left = was.current && !signedIn;
    was.current = signedIn;
    if (left) { // бүртгэлээсээ гарсан, эсвэл устгасан
      setGuest(false);
      if (router.canDismiss()) router.dismissAll();
      return router.replace('/onboarding');
    }
    if (signedIn && onAuth) {
      // Бүртгэл асуусан дэлгэц рүү нь буцаана: бөглөж байсан маягт хэвээрээ.
      if (why && !next && router.canGoBack()) return router.back();
      if (router.canDismiss()) router.dismissAll();
      return router.replace((next?.startsWith('/') && !next.startsWith('//') ? next : '/') as Href);
    }
    // Түгээсэн холбоос: ?pet=<зарын дугаар>
    if (shared && segments[0] === '(tabs)') {
      if (!signedIn) setGuest(true);
      router.replace('/');
      return router.push(`/pet/${shared}`);
    }
    if (signedIn || onAuth) return;
    if (!open) return router.replace({ pathname: '/register', params: { why: 'pets' } });
    if (!isGuest() && segments[0] === '(tabs)') return router.replace('/onboarding');
  }, [ready, signedIn, onAuth, open, shared]);
  const misplaced = signedIn ? onAuth : !onAuth && !open;

  if (!ready) return null;
  if (!configured) {
    return (
      <View style={s.center}>
        <Logo size={72} light />
        <T v="h1" c={color.inverse} style={{ textAlign: 'center' }}>Сервер холбогдоогүй байна</T>
        <T c={color.onBrand} style={{ textAlign: 'center' }}>src/lib/config.ts файлд Supabase-ийн хаяг, publishable түлхүүрийг бичнэ.</T>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: color.page }}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.page }, animation: settings.reduceMotion ? 'none' : 'default' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="reunited/[id]" options={{ animation: settings.reduceMotion ? 'none' : 'fade_from_bottom', gestureEnabled: false }} />
      </Stack>
      {misplaced ? <View style={s.center}><Icon name="paw-print" size={48} tint={color.inverse} /></View> : null}
      <ToastHost />
    </View>
  );
}

const s = themed(() => ({
  center: { ...StyleSheet.absoluteFill, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 32 },
}));
