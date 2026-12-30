import type { Pet, Report } from './types';

export const speciesName = { dog: 'Нохой', cat: 'Муур' } as const;

const two = (n: number) => String(n).padStart(2, '0');
const DAY = 24 * 3600_000;

export const daysFromNow = (n: number) => new Date(Date.now() + n * DAY).toISOString();
export const hoursAgo = (n: number) => new Date(Date.now() - n * 3600_000).toISOString();

export function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())}`;
}
export const shortDate = (iso: string) => formatDate(iso).slice(5);
export function formatTime(iso: string) {
  const d = new Date(iso);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
}
export function dayKey(d = new Date()) {
  return formatDate(d.toISOString());
}

export function timeAgo(iso: string) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (min < 1) return 'дөнгөж сая';
  if (min < 60) return `${min} минутын өмнө`;
  if (min < 24 * 60) return `${Math.floor(min / 60)} цагийн өмнө`;
  const days = Math.floor(min / 1440);
  return days === 1 ? 'өчигдөр' : `${days} хоногийн өмнө`;
}
/** Хэр удсан: «3 хоног», «5 цаг», «Нэг цаг хүрэхгүй». */
export function awayFor(from: string, to?: string | null) {
  const hours = Math.round((new Date(to ?? Date.now()).getTime() - new Date(from).getTime()) / 3600_000);
  if (hours < 1) return 'Нэг цаг хүрэхгүй';
  return hours < 24 ? `${hours} цаг` : `${Math.round(hours / 24)} хоног`;
}
export function daysLeft(iso: string) {
  const n = Math.ceil((new Date(iso).getTime() - Date.now()) / DAY);
  if (n < 0) return 'хугацаа хэтэрсэн';
  return n === 0 ? 'өнөөдөр' : n > 60 ? `${Math.round(n / 30.4)} сарын дараа` : `${n} хоногийн дараа`;
}

export function formatKm(km: number) {
  return km < 1 ? `${Math.max(50, Math.round((km * 1000) / 50) * 50)} м` : `${km.toFixed(1)} км`;
}
export const formatMoney = (n: number) => (n ? `${String(n).replace(/\B(?=(\d{3})+$)/g, ',')}₮` : 'Үнэгүй');

export function ageOf(born: string) {
  const days = Math.max(0, (Date.now() - new Date(born).getTime()) / DAY);
  if (days < 60) return `${Math.max(1, Math.round(days / 7))} долоо хоног`;
  const [from, now] = [new Date(born), new Date()];
  const months = (now.getFullYear() - from.getFullYear()) * 12 + now.getMonth() - from.getMonth() - (now.getDate() < from.getDate() ? 1 : 0);
  return months < 12 ? `${months} сар` : `${Math.floor(months / 12)} нас`;
}
export const ageYears = (pet: Pet) => (Date.now() - new Date(pet.born).getTime()) / (365.25 * DAY);

export const titleOf = (r: Report) => r.name || r.breed || speciesName[r.species];
export const subtitleOf = (r: Report) =>
  [r.name ? r.breed || speciesName[r.species] : r.breed ? speciesName[r.species] : '', r.color].filter(Boolean).join(', ').toLowerCase().replace(/^./, (c) => c.toUpperCase());

const BACK = /[аоуыёя]/i;
const CYRILLIC_END = /[а-яөүё]$/i;
/** Харьяалахын тийн ялгал: Хасар → Хасарын, Мишээл → Мишээлийн. */
export function genitive(n: string) {
  if (!CYRILLIC_END.test(n)) return `${n}-ийн`;
  const back = BACK.test(n);
  if (/н$/i.test(n)) return n + (back ? 'ы' : 'ий');
  if (/(аа|оо|ээ|өө|уу|үү|ай|ой|эй|ий|уй|үй)$/i.test(n)) return `${n}гийн`;
  if (/[аоэө]$/i.test(n)) return n.slice(0, -1) + (back ? 'ын' : 'ийн');
  return n + (back && !/[гжчшь]$/i.test(n) ? 'ын' : 'ийн');
}
/** Өгөх оршихын тийн ялгал: Хасар → Хасарт, Мишээл → Мишээлд. */
export const dative = (n: string) => n + (!CYRILLIC_END.test(n) ? '-д' : /[гврскт]$/i.test(n) ? 'т' : 'д');
