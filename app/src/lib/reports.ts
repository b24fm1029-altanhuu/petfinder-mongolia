import AsyncStorage from '@react-native-async-storage/async-storage';
import { distanceKm } from './geo';
import { sampleReports } from '../data/reports';
import type { NearbyQuery, Report, ReportInfo } from './types';

// Апп хоёр горимтой:
//   1. EXPO_PUBLIC_API_URL хоосон: жишээ зарууд + энэ утсанд хадгалсан таны зарууд.
//   2. EXPO_PUBLIC_API_URL бичсэн: petfinder-api серверээс уншиж, тийш илгээнэ.
// Дэлгэцүүд зөвхөн доорх дөрвөн функцийг дууддаг тул аль горим болохыг мэдэх шаардлагагүй.
const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');

export const usesApi = API_URL !== '';

export function listNearby(query: NearbyQuery): Promise<Report[]> {
  return usesApi ? remote.list(query) : local.list(query);
}
export function listMine(): Promise<Report[]> {
  return usesApi ? remote.mine() : local.mine();
}
export function getReport(id: string): Promise<Report | null> {
  return usesApi ? remote.get(id) : local.get(id);
}
export function createReport(input: ReportInfo): Promise<Report> {
  return usesApi ? remote.create(input) : local.create(input);
}
/** Амьтан эзэндээ очсон гэж тэмдэглэнэ. */
export function markFound(id: string): Promise<Report> {
  return usesApi ? remote.markFound(id) : local.markFound(id);
}

const blank = { kind: 'lost', name: '', breed: '', color: '', size: '', condition: '', place: '', phone: '' } as const;

/* ---------- 1. Утсан доторх өгөгдөл ---------- */

const PREFIX = 'report:';
type Stored = Omit<Report, 'mine' | 'sample' | 'distanceKm'>;

// Аппын эхний хувилбар зургийг photoUri гэж хадгалдаг байсан тул хоёуланг нь уншина.
function fromStored(json: string): Report {
  const { photoUri, ...r } = JSON.parse(json);
  return { ...blank, ...r, photo: r.photo ?? photoUri, mine: true, sample: false };
}

const local = {
  async mine() {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
    const rows = await AsyncStorage.multiGet(keys);
    return rows.flatMap(([, json]) => (json ? [fromStored(json)] : [])).sort((a, b) => Number(b.id) - Number(a.id));
  },
  async list(q: NearbyQuery) {
    return [...(await local.mine()), ...sampleReports]
      .filter((r) => r.status === 'lost' && (!q.kind || r.kind === q.kind) && (!q.species || r.species === q.species))
      .map((r) => ({ ...r, distanceKm: distanceKm(q, r) }))
      .filter((r) => r.distanceKm <= q.radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  },
  async get(id: string) {
    const sample = sampleReports.find((r) => r.id === id);
    if (sample) return sample;
    const json = await AsyncStorage.getItem(PREFIX + id);
    return json ? fromStored(json) : null;
  },
  async create(input: ReportInfo) {
    const stored: Stored = { ...input, id: String(Date.now()), status: 'lost' };
    await AsyncStorage.setItem(PREFIX + stored.id, JSON.stringify(stored));
    return fromStored(JSON.stringify(stored));
  },
  async markFound(id: string) {
    const report = await local.get(id);
    if (!report || report.sample) throw new Error('Зар олдсонгүй.');
    const { mine, sample, ...rest } = report;
    const stored: Stored = { ...rest, status: 'found', foundAt: new Date().toISOString() };
    await AsyncStorage.setItem(PREFIX + id, JSON.stringify(stored));
    return { ...stored, mine, sample };
  },
};

/* ---------- 2. petfinder-api сервер ---------- */

// API-д нэвтрэлт хараахан байхгүй тул аль зар минийх болохыг утас өөрөө санана.
const MINE_KEY = 'my-api-report-ids';

type ApiReport = {
  id: number; species: 'dog' | 'cat'; description: string; photoUrl: string;
  latitude: number; longitude: number; lastSeenAt: string;
  status: 'lost' | 'found'; foundAt: string | null; distanceKm?: number;
};

async function myIds(): Promise<string[]> {
  return JSON.parse((await AsyncStorage.getItem(MINE_KEY)) ?? '[]');
}

function fromApi({ photoUrl, id, ...r }: ApiReport, mine: string[]): Report {
  return { ...blank, ...r, id: String(id), photo: photoUrl, mine: mine.includes(String(id)), sample: false };
}

async function request(path: string, init?: RequestInit) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 10_000);
  let response: Response;
  try {
    response = await fetch(API_URL + path, { ...init, signal: abort.signal });
  } catch {
    throw new Error('Серверт холбогдож чадсангүй. Интернэтээ шалгаад дахин оролдоно уу.');
  } finally {
    clearTimeout(timer);
  }
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Сервер хүсэлтийг хүлээж авсангүй (${response.status}).`);
  return response.json();
}

const remote = {
  async list(q: NearbyQuery) {
    // API зөвхөн алга болсон амьтны зартай. «Олдсон» шүүлтүүр эзэндээ очсоныг нь харуулна.
    const params = [
      `lat=${q.latitude}`, `lng=${q.longitude}`, `radiusKm=${q.radiusKm}`, `status=${q.kind ?? 'lost'}`,
      ...(q.species ? [`species=${q.species}`] : []),
    ].join('&');
    const mine = await myIds();
    const rows: ApiReport[] | null = await request(`/reports?${params}`);
    if (!rows) throw new Error('Серверийн хаяг буруу байна.');
    return rows.map((r) => fromApi(r, mine));
  },
  async mine() {
    const ids = await myIds();
    const rows = await Promise.all(ids.map((id) => remote.get(id)));
    return rows.filter((r) => r !== null);
  },
  async get(id: string) {
    const row: ApiReport | null = await request(`/reports/${id}`);
    return row ? fromApi(row, await myIds()) : null;
  },
  async create(input: ReportInfo) {
    if (input.kind === 'found') throw new Error('Серверт олсон амьтны зар хүлээн авах хэсэг хараахан байхгүй.');
    // API-д эдгээр талбар байхгүй тул тайлбарт нь нэмж илгээнэ. Утасны дугаарыг илгээхгүй.
    const description = [
      input.name && `Нэр: ${input.name}.`, input.breed && `Үүлдэр: ${input.breed}.`, input.color && `Өнгө: ${input.color}.`,
      input.size && `Хэмжээ: ${input.size}.`, input.place && `Газар: ${input.place}.`, input.description,
    ].filter(Boolean).join(' ');
    const row: ApiReport | null = await request('/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        species: input.species, description, photoUrl: input.photo,
        latitude: input.latitude, longitude: input.longitude, lastSeenAt: input.lastSeenAt,
      }),
    });
    if (!row) throw new Error('Серверийн хаяг буруу байна.');
    const ids = [String(row.id), ...(await myIds())];
    await AsyncStorage.setItem(MINE_KEY, JSON.stringify(ids));
    return fromApi(row, ids);
  },
  async markFound(id: string) {
    const row: ApiReport | null = await request(`/reports/${id}/found`, { method: 'PATCH' });
    if (!row) throw new Error('Зар олдсонгүй.');
    return fromApi(row, await myIds());
  },
};
