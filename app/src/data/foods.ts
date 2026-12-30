/** Нохой, муурт юу өгч болох, болохгүйг товч жагсаав. */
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
