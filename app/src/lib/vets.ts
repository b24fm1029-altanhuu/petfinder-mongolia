import { Linking, Platform } from 'react-native';
import { toast } from '../components/ui';

/** Улаанбаатарын малын эмнэлгүүд. Нийтийн лавлахаас 2026.12.30-нд авсан, утсаар батлаагүй. Хамтрагч биш. */
export type Vet = { name: string; address: string; hours?: string; phones: string[]; visits?: boolean; map?: string };

export const VETS: Vet[] = [
  { name: 'Сонор', address: 'Баянзүрх, 14-р хороо, Баясах худалдааны төвийн цаана, шар 192-р байр', hours: 'Ажлын өдөр 9–18, амралтын өдөр 10–17', phones: ['9117 0547', '7603 0547'], map: 'Сонор мал эмнэлэг Улаанбаатар' },
  { name: 'SOS', address: 'Баянзүрх, Их Монгол 904. Үс засалттай', phones: ['7600 1950'], map: 'SOS мал эмнэлэг Улаанбаатар' },
  { name: 'Жонон', address: 'Чингэлтэй, 6-р хороо, Чикаго клубын зүүн талд', hours: 'Ажлын өдөр 9–19, амралтын өдөр 10–18', phones: ['7777 6680'], map: 'Жонон мал эмнэлэг Улаанбаатар' },
  { name: 'ХААИС-ийн амьтны эмнэлэг', address: 'Хан-Уул, Зайсан', phones: ['7510 7777'], map: 'ХААИС мал амьтны эмнэлэг Зайсан' },
  { name: 'Баяндэмбэрэл', address: 'Баянзүрх, 3-р хороо, Баянцэл төв', phones: ['7200 5656'], map: 'Баянцэл төв Улаанбаатар' },
  { name: 'UB-Vet', address: 'Хаягийг нь залгаж асуугаарай', phones: ['7007 3555'], map: 'UB-Vet мал эмнэлэг Улаанбаатар' },
  { name: 'Тахилт Номгон', address: 'Дуудлагаар гэрт очиж үзнэ', phones: ['9912 8276', '8906 9610'], visits: true },
];

export const call = (phone: string) =>
  Linking.openURL(`tel:+976${phone.replace(/\s/g, '')}`).catch(() => toast(`Залгаж чадсангүй. Дугаар: ${phone}`, true));

/** Мессежийн аппыг бэлэн бичвэртэй нээнэ. Зураг мессежид өөрөө орохгүй. */
export const sms = (phone: string, body: string) => {
  const ios = Platform.OS === 'ios' || (Platform.OS === 'web' && /iPhone|iPad|Mac/.test(navigator.userAgent));
  Linking.openURL(`sms:+976${phone.replace(/\s/g, '')}${ios ? '&' : '?'}body=${encodeURIComponent(body)}`).catch(() => toast(`Мессеж нээгдсэнгүй. Дугаар: ${phone}`, true));
};
export const HOUSE_CALLS = VETS.filter((v) => v.visits);
