import type { Report } from './types';

export const speciesName = { dog: 'Нохой', cat: 'Муур' } as const;
export const statusName = { lost: 'Төөрсөн', found: 'Олдсон' } as const;

export function titleOf(r: Report) {
  if (r.name) return r.name;
  return `${statusName[r.status]} ${r.species === 'dog' ? 'нохой' : 'муур'}`;
}

export function timeAgo(iso: string) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (min < 1) return 'дөнгөж сая';
  if (min < 60) return `${min} минутын өмнө`;
  if (min < 24 * 60) return `${Math.floor(min / 60)} цагийн өмнө`;
  return `${Math.floor(min / 1440)} хоногийн өмнө`;
}

const two = (n: number) => String(n).padStart(2, '0');

export function formatDate(d: Date) {
  return `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())}`;
}

export function formatKm(km: number) {
  return km < 1 ? `${Math.max(50, Math.round((km * 1000) / 50) * 50)} м` : `${km.toFixed(1)} км`;
}
