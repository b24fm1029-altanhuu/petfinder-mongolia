import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { locate, useCenter } from './geo';
import { listNearby } from './reports';
import { useStore } from './store';
import type { Report } from './types';

/** Ойролцоох зарууд. Дэлгэц рүү буцаж орох бүрд шинэчилнэ. */
export function useNearby(ask = false) {
  const center = useCenter(ask);
  const { radius } = useStore().settings;
  const [list, setList] = useState<Report[] | null>(null);
  const [error, setError] = useState('');
  const { latitude, longitude } = center.coords;

  const load = useCallback(() => {
    let live = true;
    listNearby({ latitude, longitude, radiusKm: radius }).then(
      (rows) => { if (live) { setList(rows.filter((r) => r.status === 'lost')); setError(''); } },
      (e: Error) => { if (live) { setList([]); setError(e.message); } },
    );
    return () => { live = false; };
  }, [latitude, longitude, radius]);
  useFocusEffect(load);

  return { center, radius, list, error, reload: () => { locate(); load(); } };
}
