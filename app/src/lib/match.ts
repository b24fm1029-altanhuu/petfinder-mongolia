import { distanceKm } from './geo';
import type { Report } from './types';

// Зураг харьцуулах AI холбогдоогүй. Бичсэн үүлдэр, өнгө, байршил, огноог л харьцуулна.

export type Factor = [label: string, percent: number];
export type Match = { report: Report; percent: number; factors: Factor[] };

const words = (s: string) => s.toLowerCase().split(/[^а-яёөүa-z0-9]+/).filter((w) => w.length > 2 && !/^(муур|нохой|гөлөг|эрлийз|үстэй|нүдтэй)$/.test(w));

function overlap(a: string, b: string) {
  const [x, y] = [words(a), words(b)];
  if (!x.length || !y.length) return 50;
  const common = x.filter((w) => y.includes(w)).length;
  return common ? Math.min(97, 60 + Math.round((37 * common) / Math.min(x.length, y.length))) : 15;
}

function compare(a: Report, b: Report): Match {
  const breed = overlap(a.breed, b.breed);
  const tint = overlap(`${a.color} ${a.breed}`, `${b.color} ${b.breed}`);
  const place = Math.max(5, Math.round(98 - distanceKm(a, b) * 6));
  const [lost, found] = a.kind === 'lost' ? [a, b] : [b, a];
  const days = (new Date(found.lastSeenAt).getTime() - new Date(lost.lastSeenAt).getTime()) / 86400_000;
  const date = days < -1 ? 10 : Math.max(20, Math.round(97 - Math.abs(days) * 4));
  return {
    report: b,
    percent: Math.round(breed * 0.35 + tint * 0.25 + place * 0.25 + date * 0.15),
    factors: [['Үүлдэр', breed], ['Өнгө', tint], ['Байршлын ойролцоо байдал', place], ['Огноо', date]],
  };
}

export const pairKey = (a: string, b: string) => [a, b].sort().join(':');

export function findMatches(report: Report, others: Report[], rejected: string[]): Match[] {
  return others
    .filter((o) => o.id !== report.id && o.kind !== report.kind && o.species === report.species && !o.closed && !rejected.includes(pairKey(report.id, o.id)))
    .map((o) => compare(report, o))
    .filter((m) => m.percent >= 55)
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 6);
}
