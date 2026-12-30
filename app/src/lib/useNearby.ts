import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { locate, useCenter } from './geo';
import { listNearby } from './reports';
import { useStore } from './store';
import type { Report } from './types';

/** Ойролцоох нээлттэй зарууд. Дэлгэц рүү буцаж орох бүрд шинэчилнэ. Алдаа гарвал өмнөх жагсаалт хэвээр үлдэнэ. */
export function useNearby(ask = false) {
  const center = useCenter(ask);
  const { radius } = useStore().settings;
  const [list, setList] = useState<Report[] | null>(null);
  const [error, setError] = useState('');
  const { latitude, longitude } = center.coords;
  const exact = center.ready && !center.notice; // GPS-гүй бол зай нь худал болох тул харуулахгүй
  const turn = useRef(0);

  const load = useCallback(async () => {
    const mine = ++turn.current;
    try {
      const rows = await listNearby({ latitude, longitude, radiusKm: radius });
      if (mine === turn.current) { setList(exact ? rows : rows.map(({ distanceKm: _, ...r }) => r)); setError(''); }
    } catch (e) {
      if (mine === turn.current) setError((e as Error).message);
    }
  }, [latitude, longitude, radius, exact]);
  // Гулсуур хөдөлж байхад хүсэлт бүрийг илгээхгүйн тулд бага зэрэг хүлээнэ.
  useFocusEffect(useCallback(() => {
    const timer = setTimeout(load, 150);
    return () => { clearTimeout(timer); turn.current++; };
  }, [load]));

  return { center, radius, list, error, reload: async () => { if (!center.ready) locate(); await load(); } };
}
