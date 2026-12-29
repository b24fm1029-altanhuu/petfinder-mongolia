import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Logo } from '../components/Logo';
import { Photo, T, ToastHost } from '../components/ui';
import { syncReminders } from '../lib/reminders';
import { getState, loadStore, useStore } from '../lib/store';
import { color } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Layout() {
  const [fonts, fontError] = useFonts({ Inter_400Regular, Inter_600SemiBold, Manrope_500Medium, Manrope_700Bold });
  const [loaded, setLoaded] = useState(false);
  const [splash, setSplash] = useState(true);
  const { user, settings, pets, appointments } = useStore();
  const router = useRouter();
  const segments = useSegments();
  const ready = loaded && (fonts || !!fontError);

  useEffect(() => { loadStore().then(() => setLoaded(true)); }, []);
  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
    const timer = setTimeout(() => setSplash(false), 1400);
    return () => clearTimeout(timer);
  }, [ready]);

  useEffect(() => { if (ready) syncReminders().catch(() => {}); }, [ready, pets, appointments, settings]);

  // Бүртгэлгүй бол танилцуулга руу, нэвтэрсэн бол нүүр рүү.
  const guest = ['onboarding', 'login', 'register'].includes(segments[0] ?? '');
  useEffect(() => {
    if (!ready || guest !== !!user) return;
    if (router.canDismiss()) router.dismissAll();
    router.replace(user ? '/' : '/onboarding');
    if (user && !getState().pets.length && !getState().events.length) setTimeout(() => router.push('/pet-form?first=1'), 0);
  }, [ready, guest, user]);

  if (!ready) return null;
  return (
    <View style={{ flex: 1, backgroundColor: color.page }}>
      <StatusBar style={splash ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.page }, animation: settings.reduceMotion ? 'none' : 'default' }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
      {splash ? (
        <View style={s.splash}>
          <Logo size={88} light />
          <T v="display" c={color.inverse} style={{ textAlign: 'center' }}>PetFinder Mongolia</T>
          <T c={color.onBrand} style={{ textAlign: 'center' }}>Амьтдаа хайрлая, хамтдаа хамгаалъя.</T>
          <Photo src="hero" style={{ width: 280, height: 240, borderRadius: 8 }} />
        </View>
      ) : null}
      <ToastHost />
    </View>
  );
}

const s = StyleSheet.create({
  splash: { ...StyleSheet.absoluteFill, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center', gap: 24, padding: 20 },
});
