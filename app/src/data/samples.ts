import { daysFromNow, hoursAgo } from '../lib/format';
import type { Coords, Pet, Species } from '../lib/types';

// ЖИШЭЭ ӨГӨГДӨЛ. Эмнэлэг, дэлгүүр, бараа, үнэ, зар бүгд зохиомол.

export const SAMPLE_USER = { name: 'Номин', phone: '9900 0000', email: 'nomin@example.mn', district: 'Хан-Уул' };

const months = (kgs: number[]) =>
  kgs.map((kg, i) => ({ kg, month: ((new Date().getMonth() - (kgs.length - 1 - i) + 12) % 12) + 1 }));

export const seedPets = (): Pet[] => [
  { id: 'p1', species: 'dog', name: 'Хасар', breed: 'Леонбергер', sex: 'Эр', born: daysFromNow(-1690), weight: 32,
    weights: months([29, 30, 31, 31, 32]), color: 'Хар, хүрэн', allergy: 'Тахиа', mark: 'Цээжиндээ цайвар толботой',
    history: '2 жилийн өмнө ходоод нь хямарч байсан', photo: 'leo',
    vaccines: [
      { name: 'Галзуугийн вакцин', date: daysFromNow(-294), next: daysFromNow(71), kind: 'vaccine' },
      { name: 'Туулгалт', date: daysFromNow(-83), next: daysFromNow(8), kind: 'pill' },
    ],
    visits: [{ name: 'Урьдчилан сэргийлэх үзлэг', date: daysFromNow(-100) }, { name: 'Шүдний цэвэрлэгээ', date: daysFromNow(-270) }] },
  { id: 'p2', species: 'cat', name: 'Мишээл', breed: 'Мэйн кун', sex: 'Эм', born: daysFromNow(-860), weight: 5.8,
    weights: months([5.1, 5.3, 5.4, 5.6, 5.8]), color: 'Алаг', allergy: '', mark: 'Урт сүүлтэй, судалтай', history: '', photo: 'mei',
    vaccines: [{ name: 'Нийлмэл вакцин', date: daysFromNow(-356), next: daysFromNow(9), kind: 'vaccine' }],
    visits: [{ name: 'Ариутгал', date: daysFromNow(-210) }] },
];

export type Clinic = Coords & {
  id: string; name: string; district: string; hours: string; short: string; open: number; close: number;
  tags: string[]; services: string; doctors: { name: string; role: string }[]; online: boolean;
};
export const clinics: Clinic[] = [
  { id: 'c1', name: 'Ногоон Сарвуу', district: 'Хан-Уул', hours: '09:00–20:00', short: '09–20', open: 9, close: 20,
    tags: ['Мэс засал', 'Вакцин', 'Онлайн'], services: 'вакцин, мэс засал', online: true, latitude: 47.9102, longitude: 106.9108,
    doctors: [{ name: 'Б. Саруул', role: 'Ерөнхий малын эмч' }, { name: 'Д. Энхжин', role: 'Мэс засалч' }] },
  { id: 'c2', name: 'Анд амьтны эмнэлэг', district: 'Сүхбаатар', hours: '24 цаг', short: '24 цаг', open: 0, close: 24,
    tags: ['24 цаг', 'Мэс засал', 'Вакцин'], services: 'яаралтай тусламж', online: false, latitude: 47.9391, longitude: 106.9285,
    doctors: [{ name: 'О. Мөнх', role: 'Яаралтай тусламжийн эмч' }, { name: 'Г. Наран', role: 'Мэс засалч' }] },
  { id: 'c3', name: 'Хишиг мал эмнэлэг', district: 'Баянзүрх', hours: '10:00–18:00', short: '10–18', open: 10, close: 18,
    tags: ['Вакцин'], services: 'үзлэг, туулгалт', online: false, latitude: 47.9124, longitude: 106.9672,
    doctors: [{ name: 'Т. Болор', role: 'Ерөнхий малын эмч' }] },
];

export type Adoptable = {
  id: string; name: string; species: Species; breed: string; sex: string; age: string; young?: boolean; kids?: boolean;
  photo: string; traits: string[]; about: string; org: string;
};
export const adoptables: Adoptable[] = [
  { id: 'a1', name: 'Шаргал', species: 'cat', breed: 'Эрлийз муур', sex: 'Эм', age: '1 нас', kids: true, photo: 'gin', org: 'Жишээ түр асрах гэр',
    traits: ['Тайван', 'Хүүхдэд ээлтэй', 'Гэрт дассан'], about: 'Шаргалыг өвлийн хүйтэнд орцноос аварсан. Одоо эрүүл, тоглох дуртай, хүний өвөр дээр унтах дуртай.' },
  { id: 'a2', name: 'Бамбарууш', species: 'dog', breed: 'Леонбергер эрлийз', sex: 'Эр', age: '4 сар', young: true, photo: 'pup', org: 'Жишээ хамгаалах байр',
    traits: ['Идэвхтэй', 'Сурамтгай'], about: 'Дөрвөн сартай. Том болох тул хашаатай айлд тохиромжтой.' },
  { id: 'a3', name: 'Сүүн', species: 'cat', breed: 'Рагдолл', sex: 'Эм', age: '2 нас', kids: true, photo: 'rag', org: 'Жишээ түр асрах гэр',
    traits: ['Дөлгөөн', 'Чимээгүй'], about: 'Хүний өвөрт суух дуртай. Өөр мууртай эвтэй.' },
  { id: 'a4', name: 'Бамбар', species: 'dog', breed: 'Сенбернар', sex: 'Эр', age: '3 нас', photo: 'ber', org: 'Жишээ хамгаалах байр',
    traits: ['Дөлгөөн', 'Том биетэй'], about: 'Тайван зантай. Өдөрт хоёр удаа удаан алхах шаардлагатай.' },
  { id: 'a5', name: 'Пүүжээ', species: 'dog', breed: 'Мопс', sex: 'Эр', age: '5 нас', kids: true, photo: 'pug', org: 'Жишээ түр асрах гэр',
    traits: ['Гэрт дассан', 'Хүүхдэд ээлтэй'], about: 'Эрүүл, хүнд дуртай. Тайван гэр хайж байна.' },
  { id: 'a6', name: 'Саарал', species: 'cat', breed: 'Британи эрлийз', sex: 'Эр', age: '3 нас', photo: 'bri', org: 'Жишээ хамгаалах байр',
    traits: ['Бие даасан'], about: 'Эхэндээ ичимхий, дассаныхаа дараа эелдэг.' },
];

export type Shop = { id: string; name: string; fee: number };
export const shops: Shop[] = [
  { id: 'm1', name: 'Сарвуу Маркет', fee: 5000 },
  { id: 'm2', name: 'Ногоон Таваг', fee: 6000 },
  { id: 'm3', name: 'Дулаан Үүр', fee: 4000 },
];

export type Category = 'dogfood' | 'catfood' | 'sand' | 'treat' | 'gear';
export type Product = {
  id: string; shop: string; name: string; category: Category; sizes: { label: string; price: number }[];
  photo: string; tint: string; main: string; allergens: string[]; facts: [string, string][];
};
const food = (protein: string, age: string): [string, string][] => [['Уураг', protein], ['Нас', age], ['Дуусах огноо', '2027.11.30']];
export const products: Product[] = [
  { id: 'b1', shop: 'm1', name: 'Хонины махтай хоол', category: 'dogfood', photo: 'leo', tint: '#153D32', main: 'Хонины мах, будаа', allergens: [],
    sizes: [{ label: '10 кг', price: 128000 }, { label: '5 кг', price: 69000 }, { label: '1.5 кг', price: 24000 }], facts: food('24%', '1 нас ба түүнээс дээш') },
  { id: 'b2', shop: 'm2', name: 'Загастай хоол', category: 'catfood', photo: 'bri', tint: '#4F7A69', main: 'Загас, вандуй', allergens: ['Загас'],
    sizes: [{ label: '2 кг', price: 36000 }, { label: '400 г', price: 9000 }], facts: food('32%', '1 нас ба түүнээс дээш') },
  { id: 'b3', shop: 'm3', name: 'Гөлөгний хоол', category: 'dogfood', photo: 'shi', tint: '#D7A45B', main: 'Тахиа, овъёос', allergens: ['Тахиа'],
    sizes: [{ label: '5 кг', price: 74000 }, { label: '1.5 кг', price: 26000 }], facts: food('28%', '2–12 сар') },
  { id: 'b4', shop: 'm1', name: 'Хатаасан амттан', category: 'treat', photo: 'leo', tint: '#153D32', main: 'Хонины уушги', allergens: [],
    sizes: [{ label: '200 г', price: 12000 }], facts: [['Нас', '6 сараас дээш'], ['Дуусах огноо', '2027.08.15']] },
  { id: 'b5', shop: 'm3', name: 'Үнэр дарагч элс', category: 'sand', photo: 'rag', tint: '#4F7A69', main: 'Бентонит', allergens: [],
    sizes: [{ label: '10 л', price: 22000 }], facts: [['Хэрэглээ', 'Муурын жорлон']] },
  { id: 'b6', shop: 'm2', name: 'Гэрэлтдэг хүзүүвч', category: 'gear', photo: 'shi', tint: '#D7A45B', main: 'Нейлон, USB цэнэглэгч', allergens: [],
    sizes: [{ label: 'M', price: 18000 }, { label: 'L', price: 20000 }], facts: [['Хэрэглээ', 'Харанхуйд харагдана']] },
];

export type AdKind = 'adopt' | 'foster' | 'goods' | 'service' | 'sale';
export const adKindName: Record<AdKind, string> = {
  adopt: 'Үрчлүүлэх', foster: 'Түр асруулах', goods: 'Бараа', service: 'Үйлчилгээ', sale: 'Амьтан зарах',
};
export type Boost = '' | 'vip' | 'top' | 'up';
export type Ad = {
  id: string; kind: AdKind; title: string; price: number; place: string; photo: string; photos?: string[]; boost: Boost;
  about: string; at: string; mine?: boolean; pending?: boolean; adoptId?: string;
};
export const sampleAds: Ad[] = [
  { id: 'd1', kind: 'adopt', title: '8 сартай муур', price: 0, place: 'Баянзүрх', photo: 'gin', boost: 'vip', at: hoursAgo(26), adoptId: 'a1', about: 'Вакцинтай, ариутгасан. Тайван, хүүхдэд ээлтэй.' },
  { id: 'd2', kind: 'sale', title: 'Гөлөг, гэрчилгээтэй', price: 1800000, place: 'Хан-Уул', photo: 'pup', boost: 'vip', at: hoursAgo(30), about: '75 хоногтой. Вакцинтай, чиптэй. Үржүүлгийн зөвшөөрөл: ЖИШЭЭ-014.' },
  { id: 'd3', kind: 'foster', title: '2 долоо хоног харах', price: 0, place: 'Баянгол', photo: 'rag', boost: 'top', at: hoursAgo(9), about: 'Хөдөө явах тул. Хоол, хэрэгслийг нь өгнө.' },
  { id: 'd4', kind: 'adopt', title: 'Том нохой', price: 0, place: 'Налайх', photo: 'ber', boost: '', at: hoursAgo(40), adoptId: 'a4', about: 'Тайван зантай, хашаатай айлд тохиромжтой.' },
  { id: 'd5', kind: 'service', title: 'Нохой салхилуулна', price: 15000, place: 'Сүхбаатар', photo: 'pug', boost: '', at: hoursAgo(50), about: 'Нэг удаа 40 минут. Том нохой авна.' },
  { id: 'd6', kind: 'adopt', title: 'Нас бие гүйцсэн муур', price: 0, place: 'Чингэлтэй', photo: 'bri', boost: '', at: hoursAgo(70), adoptId: 'a6', about: 'Эхэндээ ичимхий, дассаныхаа дараа эелдэг.' },
];
export const boosts: { key: Exclude<Boost, ''>; name: string; price: number; text: string; icon: 'award' | 'megaphone' | 'plus' }[] = [
  { key: 'vip', name: 'VIP', price: 15000, text: 'Жагсаалтын хамгийн дээр, 7 хоног', icon: 'award' },
  { key: 'top', name: 'Онцгой', price: 8000, text: 'Ангилал дотроо дээгүүр, 7 хоног', icon: 'megaphone' },
  { key: 'up', name: 'Дээш өргөх', price: 2000, text: 'Нэг удаа шинэ зар мэт дээш гарна', icon: 'plus' },
];

export type UrgentCase = Coords & {
  id: string; title: string; photo: string; at: string; by: string; helper: string; helperText: string; step: number; place: string; district: string;
};
export const urgentCases: UrgentCase[] = [
  { id: 'u1', title: 'Доголсон гөлөг', photo: 'pup', at: hoursAgo(0.2), by: 'Сарнай', helper: 'Болд', helperText: '8 минутын зайтай', step: 1,
    place: 'Автобусны буудлын ард', district: 'Баянзүрх', latitude: 47.9155, longitude: 106.9329 },
  { id: 'u2', title: 'Орцонд орсон муур', photo: 'bri', at: hoursAgo(1.6), by: 'Тэмүүлэн', helper: '', helperText: '', step: 0,
    place: '13-р хороолол, 24-р байр', district: 'Баянзүрх', latitude: 47.9205, longitude: 106.9537 },
];

export type Food = { name: string; note: string; group: 'ok' | 'little' | 'no'; allergen?: string };
export const foods: Food[] = [
  { name: 'Чанасан хонины мах', note: 'Давс, амтлагчгүй', group: 'ok', allergen: 'Хонь' },
  { name: 'Чанасан загас', note: 'Ясыг нь бүрэн авсан', group: 'ok', allergen: 'Загас' },
  { name: 'Чанасан тахиа', note: 'Ясгүй, арьсгүй', group: 'ok', allergen: 'Тахиа' },
  { name: 'Чанасан хулуу, лууван', note: 'Хоолонд нь бага зэрэг хольж', group: 'ok' },
  { name: 'Цагаан будаа', note: 'Гол хоол болгохгүй', group: 'little' },
  { name: 'Өндөг', note: 'Сайтар чанасан', group: 'little', allergen: 'Өндөг' },
  { name: 'Шоколад', note: 'Хордуулах аюултай', group: 'no' },
  { name: 'Сонгино, сармис', note: 'Цусны эсийг гэмтээнэ', group: 'no' },
  { name: 'Усан үзэм, үзэм', note: 'Бөөрөнд аюултай', group: 'no' },
  { name: 'Ксилитолтой чихэр', note: 'Цусны сахар огцом буурна', group: 'no' },
];
