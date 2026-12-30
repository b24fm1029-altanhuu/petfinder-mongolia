import * as Location from 'expo-location';
import { useEffect, useSyncExternalStore } from 'react';
import { Linking } from 'react-native';
import { getState } from './store';
import type { Coords } from './types';

/** Сүхбаатарын талбай. Утасны байршил олдохгүй үед эндээс хайна. */
export const UB_CENTER: Coords = { latitude: 47.9189, longitude: 106.9176 };

/** Дүүргүүдийн ойролцоо цэг. GPS унтраалттай үед зарын байршил болно. */
export const DISTRICTS: { name: string; coords: Coords }[] = [
  { name: 'Сүхбаатар', coords: { latitude: 47.926, longitude: 106.922 } },
  { name: 'Хан-Уул', coords: { latitude: 47.886, longitude: 106.905 } },
  { name: 'Баянзүрх', coords: { latitude: 47.917, longitude: 106.985 } },
  { name: 'Баянгол', coords: { latitude: 47.912, longitude: 106.868 } },
  { name: 'Чингэлтэй', coords: { latitude: 47.94, longitude: 106.905 } },
  { name: 'Сонгинохайрхан', coords: { latitude: 47.915, longitude: 106.815 } },
];

export function distanceKm(a: Coords, b: Coords) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) *
      Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

const timeout = (ms: number) => new Promise<null>((resolve) => setTimeout(() => resolve(null), ms));

/** Утасны байршил. Зөвшөөрөөгүй, эсвэл GPS хариу өгөхгүй бол null. */
export async function getMyCoords(): Promise<Coords | null> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return null;
    const current = Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null);
    // Байшин дотор GPS удаж болох тул 8 секундээс илүү хүлээхгүй.
    const position =
      (await Promise.race([current, timeout(8000)])) ?? (await Location.getLastKnownPositionAsync());
    if (!position) return null;
    return { latitude: position.coords.latitude, longitude: position.coords.longitude };
  } catch {
    return null;
  }
}

/* Хайлтын төв. Бүх дэлгэц нэг байршлыг хамтдаа ашиглана. */

type Center = { coords: Coords; ready: boolean; notice: string };
let center: Center = { coords: UB_CENTER, ready: false, notice: '' };
const listeners = new Set<() => void>();
const publish = (next: Center) => {
  center = next;
  listeners.forEach((l) => l());
};

/** Байршлыг дахин тогтооно. Газрын зураг арилахгүйн тулд өмнө нь мэдэж байсан бол ready хэвээр үлдэнэ. */
export async function locate(): Promise<Center> {
  const fallback = (notice: string) => { publish({ coords: UB_CENTER, ready: true, notice }); return center; };
  if (!getState().settings.location) return fallback('Тохиргоонд байршил унтраалттай тул Сүхбаатарын талбайгаас хайж байна.');
  const me = await getMyCoords();
  if (!me) return fallback('Байршил олдсонгүй тул Сүхбаатарын талбайгаас хайж байна.');
  publish({ coords: me, ready: true, notice: '' });
  return center;
}

/** ask: байршлын зөвшөөрлийг энэ дэлгэц дээр асуух эсэх. */
export function useCenter(ask = false) {
  const value = useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => center, () => center,
  );
  useEffect(() => {
    if (ask && !center.ready) locate();
  }, [ask]);
  return value;
}

/** Утасны жинхэнэ газрын зураг дээр хайна. */
export const searchMaps = (query: string) =>
  Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`).catch(() => {});
export const findVets = () => searchMaps('малын эмнэлэг');
export const openMaps = (c: Coords) => searchMaps(`${c.latitude},${c.longitude}`);
