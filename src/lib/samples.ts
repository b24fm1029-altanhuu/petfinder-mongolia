import type { Report } from './types';

// ЖИШЭЭ ӨГӨГДӨЛ. Амьтад, нэр, газар бүгд зохиомол.
// Зураг: Oxford-IIIT Pet Dataset, CC BY-SA 4.0, засварласан.
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

type Sample = Omit<Report, 'mine' | 'sample'>;

const list: Sample[] = [
  {
    id: 's1', species: 'dog', name: 'Балт', place: 'Зайсан', status: 'lost',
    description: 'Шиба ину. Хүзүүндээ ногоон тэмдэгтэй, хүнд ээлтэй. Чанга дуунаас айдаг тул хөөж болохгүй.',
    photo: require('../../assets/samples/shi.jpg'),
    latitude: 47.8868, longitude: 106.9142, lastSeenAt: hoursAgo(2),
  },
  {
    id: 's2', species: 'dog', name: 'Цасан', place: 'Сансар', status: 'lost',
    description: 'Самоед. Цэвэр цагаан, том биетэй. Хүзүүвчгүй.',
    photo: require('../../assets/samples/sam.jpg'),
    latitude: 47.9236, longitude: 106.9447, lastSeenAt: hoursAgo(26),
  },
  {
    id: 's3', species: 'cat', name: 'Саран', place: 'Чингэлтэй', status: 'lost',
    description: 'Орос хөх. Саарал үстэй, ногоон нүдтэй. Цонхоор гарсан.',
    photo: require('../../assets/samples/rb.jpg'),
    latitude: 47.9412, longitude: 106.9043, lastSeenAt: hoursAgo(74),
  },
  {
    id: 's4', species: 'cat', name: 'Шаргал', place: 'Яармаг', status: 'lost',
    description: 'Мэйн кун. Урт шаргал үстэй, том биетэй. Танихгүй хүнээс зугтдаг.',
    photo: require('../../assets/samples/gin.jpg'),
    latitude: 47.8672, longitude: 106.8178, lastSeenAt: hoursAgo(50),
  },
  {
    id: 's5', species: 'dog', name: 'Рекс', place: 'Нарны зам', status: 'found',
    description: 'Бигль. Хар хүзүүвчтэй. Хөрш нь таньж, эзэнд нь хүргэж өгсөн.',
    photo: require('../../assets/samples/bea.jpg'),
    latitude: 47.9086, longitude: 106.9296, lastSeenAt: hoursAgo(30), foundAt: hoursAgo(6),
  },
  {
    id: 's6', species: 'cat', name: 'Манан', place: '13-р хороолол', status: 'found',
    description: 'Британи богино үст. Саарал үстэй, шар нүдтэй. Орцныхоо үүдэнд сууж байсан.',
    photo: require('../../assets/samples/bri.jpg'),
    latitude: 47.9199, longitude: 106.9561, lastSeenAt: hoursAgo(98), foundAt: hoursAgo(70),
  },
];

export const samples: Report[] = list.map((r) => ({ ...r, mine: false, sample: true }));
