import { hoursAgo } from '../lib/format';
import type { Report } from '../lib/types';

// ЖИШЭЭ ӨГӨГДӨЛ. Амьтад, нэр, газар бүгд зохиомол.
type Row = Pick<Report, 'id' | 'kind' | 'species' | 'name' | 'breed' | 'color' | 'size' | 'place' | 'description' | 'photo' | 'latitude' | 'longitude'> & { hours: number };

const rows: Row[] = [
  { id: 's1', kind: 'lost', species: 'dog', name: 'Балт', breed: 'Шиба ину', color: 'Шар', size: 'Дунд', place: 'Зайсан', hours: 2,
    description: 'Ногоон тэмдэгтэй, хүнд ээлтэй. Чанга дуунаас айдаг тул хөөж болохгүй.', photo: 'shi', latitude: 47.8908, longitude: 106.9142 },
  { id: 's5', kind: 'found', species: 'cat', name: '', breed: 'Саарал муур', color: 'Шар нүдтэй', size: 'Дунд', place: '13-р хороолол', hours: 5,
    description: 'Орцны үүдэнд сууж байсан. Гэрт дассан бололтой.', photo: 'bri', latitude: 47.9199, longitude: 106.9561 },
  { id: 's2', kind: 'lost', species: 'dog', name: 'Цасан', breed: 'Самоед', color: 'Цагаан', size: 'Том', place: 'Сансар', hours: 26,
    description: 'Цэвэр цагаан, том биетэй. Хүзүүвчгүй.', photo: 'sam', latitude: 47.9236, longitude: 106.9447 },
  { id: 's6', kind: 'found', species: 'dog', name: '', breed: 'Бигль', color: 'Алаг', size: 'Дунд', place: 'Нарны зам', hours: 30,
    description: 'Хар хүзүүвчтэй, өлссөн байдалтай байсан. Одоо манайд байгаа.', photo: 'bea', latitude: 47.9086, longitude: 106.9296 },
  { id: 's7', kind: 'found', species: 'dog', name: '', breed: 'Шиба ину', color: 'Шар', size: 'Дунд', place: 'Богд хааны музей', hours: 1.5,
    description: 'Цасан дээр ганцаараа явж байсан. Хар хүзүүвчтэй.', photo: 'snow', latitude: 47.8975, longitude: 106.9066 },
  { id: 's3', kind: 'lost', species: 'cat', name: 'Саран', breed: 'Орос хөх', color: 'Саарал', size: 'Жижиг', place: 'Чингэлтэй', hours: 74,
    description: 'Ногоон нүдтэй. Цонхоор гарсан.', photo: 'rb', latitude: 47.9412, longitude: 106.9043 },
  { id: 's8', kind: 'found', species: 'cat', name: '', breed: 'Шаргал муур', color: 'Шар', size: 'Дунд', place: 'Яармаг', hours: 27,
    description: 'Урт үстэй, том биетэй. Хүнээс айхгүй.', photo: 'gin', latitude: 47.8672, longitude: 106.8178 },
  { id: 's9', kind: 'found', species: 'dog', name: '', breed: 'Гөлөг', color: 'Хар, хүрэн', size: 'Жижиг', place: 'Сансар', hours: 50,
    description: 'Улбар шар тэмдэгтэй, 4 сартай бололтой.', photo: 'pup', latitude: 47.9262, longitude: 106.9502 },
];

export const sampleReports: Report[] = rows.map(({ hours, ...r }) => ({
  ...r, condition: '', phone: '', lastSeenAt: hoursAgo(hours), status: 'lost', mine: false, sample: true,
}));
