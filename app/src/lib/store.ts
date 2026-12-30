import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import type { IconName } from '../components/icons';
import type { ThemeChoice } from '../theme';
import { dayKey } from './format';
import type { Triage } from './triage';
import type { Pet } from './types';

// Зөвхөн энэ утсанд хадгалагдах өгөгдөл: амьтны бүртгэл, вакцин, хоол, тохиргоо, утасны дугаар.
// Зар, харсан мэдээ, чат серверт байдаг (reports.ts, chats.ts). Бүртгэл бүр өөрийн тусдаа хадгалалттай.

export type User = { name: string; phone: string; email: string; district: string };
export type Event = { id: string; icon: IconName; title: string; text: string; to: string; at: string };
export type Daily = { fed: boolean[]; water: number };
/** PET AI-тай хийсэн яриа. Зөвхөн энэ утсанд хадгалагдана. */
export type AiTurn = { from: 'me' | 'ai'; text: string; photo?: string; failed?: string };
export type Settings = {
  vaccine: boolean; feeding: boolean; location: boolean; reduceMotion: boolean;
  /** PET AI ашиглахыг зөвшөөрсөн. */
  ai: boolean;
  /** Сонгосон амьтныхаа бүртгэлийг PET AI-д хамт илгээх. */
  aiPet: boolean;
  theme: ThemeChoice;
  /** Хайлтын радиус, км. */
  radius: number;
};

export type State = {
  user: User | null;
  pets: Pet[];
  petId: string;
  rejected: string[];
  events: Event[];
  ai: AiTurn[];
  readNotifs: string[];
  daily: Record<string, Daily>;
  symptom: { petId: string; symptoms: string[]; note: string; duration: string; water: string; result: Triage } | null;
  settings: Settings;
};

const initial = (): State => ({
  user: null, pets: [], petId: '', rejected: [], events: [], ai: [], readNotifs: [], daily: {}, symptom: null,
  settings: { vaccine: true, feeding: false, location: true, reduceMotion: false, ai: false, aiPet: false, theme: 'auto', radius: 30 },
});

const KEY = 'app-state-v3:';
/** 0.3 хүртэлх хувилбарын сервергүй үеийн өгөгдөл. */
const OLD_KEY = 'app-state-v2';
const OLD_OWNER = 'app-state-v2-owner';
const PHOTO = 'photo:';
const savedPhotos = new Set<string>();

// Зургийг тус тусад нь хадгална: Android нэг мөрөнд 2 МБ-аас их өгөгдөл уншдаггүй.
function photoKey(data: string) {
  let a = 7;
  let b = 11;
  for (let i = 0; i < data.length; i++) {
    a = (Math.imul(a, 31) + data.charCodeAt(i)) | 0;
    b = (Math.imul(b, 37) + data.charCodeAt(i)) | 0;
  }
  return `${PHOTO}${data.length}-${a >>> 0}-${b >>> 0}`;
}

let state = initial();
let key = '';
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const publish = () => listeners.forEach((l) => l());

async function save() {
  timer = undefined;
  if (!key) return;
  const at = key;
  const photos: [string, string][] = [];
  const json = JSON.stringify(state, (_, v) => {
    if (typeof v !== 'string' || !v.startsWith('data:')) return v;
    const id = photoKey(v);
    if (!savedPhotos.has(id)) photos.push([id, v]);
    savedPhotos.add(id);
    return id;
  });
  if (photos.length) await AsyncStorage.multiSet(photos);
  await AsyncStorage.setItem(at, json);
}
async function flush() {
  if (!timer) return;
  clearTimeout(timer);
  await save().catch(() => {});
}

export const getState = () => state;

/** Төлөвийг өөрчилж, утсанд хадгална. Жишээ: setState({ petId: 'p2' }) */
export function setState(patch: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  publish();
  clearTimeout(timer);
  timer = setTimeout(() => save().catch(() => {}), 200); // гулсуур мэт олон өөрчлөлтийг нэг удаа бичнэ
}

export function useStore() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, getState, getState);
}

async function read(from: string): Promise<Partial<State> | null> {
  try {
    const json = await AsyncStorage.getItem(from);
    if (!json) return null;
    const keys = [...new Set(json.match(/photo:\d+-\d+-\d+/g) ?? [])];
    const photos = new Map(await AsyncStorage.multiGet(keys));
    keys.forEach((k) => savedPhotos.add(k));
    return JSON.parse(json, (_, v) => (typeof v === 'string' && v.startsWith(PHOTO) ? photos.get(v) ?? '' : v));
  } catch {
    return null; // Уншигдахгүй бол анхны төлөвөөр эхэлнэ.
  }
}

/** Хуучин хувилбарт бүртгэсэн амьтдыг энэ утсан дээр хамгийн түрүүнд нэвтэрсэн бүртгэлд шилжүүлнэ. */
async function readOld(uid: string): Promise<Partial<State> | null> {
  const owner = await AsyncStorage.getItem(OLD_OWNER);
  if (owner && owner !== uid) return null;
  const old = await read(OLD_KEY);
  if (!old) return null;
  await AsyncStorage.setItem(OLD_OWNER, uid);
  const pets = (old.pets ?? []).filter((p) => p.id !== 'p1' && p.id !== 'p2'); // жишээ амьтад
  return { user: old.user, pets, petId: '', daily: old.daily, settings: old.settings && { ...old.settings, radius: 30 } };
}

export async function openStore(uid: string, seed?: { name: string; district: string; email: string }) {
  await flush();
  const base = initial();
  const own = await read(KEY + uid);
  const saved = own ?? (await readOld(uid)) ?? {};
  key = KEY + uid;
  const user = { name: '', phone: '', email: '', district: '', ...saved.user, ...seed };
  state = { ...base, ...saved, user, settings: { ...base.settings, ...saved.settings } };
  publish();
  if (!own) await save().catch(() => {});
}

export async function closeStore() {
  await flush();
  key = '';
  state = initial();
  publish();
}

export const usePet = (): Pet | undefined => {
  const s = useStore();
  return s.pets.find((p) => p.id === s.petId) ?? s.pets[0];
};

export function addEvent(e: Omit<Event, 'id' | 'at'>) {
  setState((s) => ({ events: [{ ...e, id: `e${Date.now()}`, at: new Date().toISOString() }, ...s.events].slice(0, 30) }));
}

export const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

const dailyKey = (petId: string) => `${petId}:${dayKey()}`;
const emptyDay = (): Daily => ({ fed: [false, false], water: 0 });
export const useDaily = (petId = ''): Daily => ({ ...emptyDay(), ...useStore().daily[dailyKey(petId)] });
export function setDaily(petId: string, patch: Partial<Daily>) {
  setState((s) => {
    const id = dailyKey(petId);
    const today = s.daily[id] ?? emptyDay();
    return { daily: { [id]: { ...today, ...patch }, ...Object.fromEntries(Object.entries(s.daily).filter(([k]) => k !== id && k.endsWith(dayKey()))) } };
  });
}
