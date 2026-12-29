import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import type { IconName } from '../components/icons';
import { SAMPLE_USER, seedPets, type Ad } from '../data/samples';
import type { Answer, Triage } from './brain';
import { dayKey, daysFromNow } from './format';
import type { Pet } from './types';

// Хэрэглэгчийн өөрийн өгөгдөл: бүртгэл, амьтад, сагс, зар, тохиргоо.
// Сервер байхгүй тул бүгд зөвхөн энэ утсанд (AsyncStorage) хадгалагдана.

export type User = { name: string; phone: string; email: string; district: string };
export type Event = { id: string; icon: IconName; title: string; text: string; to: string; at: string };
export type Message = { from: 'me'; text: string; photo?: string } | { from: 'ai'; answer: Answer };
export type Daily = { fed: boolean[]; water: number; mood: number[] };
export type Settings = {
  match: boolean; nearby: boolean; vaccine: boolean; feeding: boolean;
  location: boolean; hidePhone: boolean; reduceMotion: boolean;
  /** Хайлтын радиус, км. */
  radius: number;
};

export type State = {
  user: User | null;
  /** Гарсны дараа буцаад нэвтрэхэд хэрэглэнэ. */
  account: User | null;
  pets: Pet[];
  petId: string;
  saved: string[];
  adoptRequests: string[];
  cart: { product: string; size: string; qty: number }[];
  ads: Ad[];
  draft: Record<string, unknown> | null;
  caseSteps: Record<string, number>;
  appointments: { clinic: string; at: string }[];
  sightings: Record<string, { place: string; at: string; note?: string }[]>;
  rejected: string[];
  events: Event[];
  readNotifs: string[];
  daily: Record<string, Daily>;
  symptom: { petId: string; symptoms: string[]; note: string; duration: string; water: string; result: Triage } | null;
  chat: Message[];
  settings: Settings;
};

const initial = (): State => ({
  user: null, account: null, pets: [], petId: '', saved: [], adoptRequests: [], cart: [], ads: [], draft: null, caseSteps: {},
  appointments: [], sightings: {}, rejected: [], events: [], readNotifs: [], daily: {}, symptom: null, chat: [],
  settings: { match: true, nearby: true, vaccine: true, feeding: false, location: true, hidePhone: true, reduceMotion: false, radius: 5 },
});

const KEY = 'app-state-v2';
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

async function save() {
  const photos: [string, string][] = [];
  const json = JSON.stringify(state, (_, v) => {
    if (typeof v !== 'string' || !v.startsWith('data:')) return v;
    const key = photoKey(v);
    if (!savedPhotos.has(key)) photos.push([key, v]);
    savedPhotos.add(key);
    return key;
  });
  if (photos.length) await AsyncStorage.multiSet(photos);
  await AsyncStorage.setItem(KEY, json);
}
let state = initial();
let timer: ReturnType<typeof setTimeout>;
const listeners = new Set<() => void>();

export const getState = () => state;

/** Төлөвийг өөрчилж, утсанд хадгална. Жишээ: setState({ petId: 'p2' }) */
export function setState(patch: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  listeners.forEach((l) => l());
  clearTimeout(timer);
  timer = setTimeout(() => save().catch(() => {}), 200); // гулсуур мэт олон өөрчлөлтийг нэг удаа бичнэ
}

export function useStore() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, getState, getState);
}

export async function loadStore() {
  try {
    const json = await AsyncStorage.getItem(KEY);
    if (json) {
      const keys = [...new Set(json.match(/photo:\d+-\d+-\d+/g) ?? [])];
      const photos = new Map(await AsyncStorage.multiGet(keys));
      keys.forEach((k) => savedPhotos.add(k));
      const saved = JSON.parse(json, (_, v) => (typeof v === 'string' && v.startsWith(PHOTO) ? photos.get(v) ?? '' : v));
      const base = initial();
      state = { ...base, ...saved, settings: { ...base.settings, ...saved.settings } };
    }
  } catch {
    // Уншигдахгүй бол анхны төлөвөөр эхэлнэ.
  }
  listeners.forEach((l) => l());
}

export function signUp(user: User) {
  setState({ ...initial(), user, account: user, settings: state.settings });
}
export function signOut() {
  setState({ user: null });
}
/** Жишээ амьтад, эмчийн цагтай нь хамт. */
export function addSamplePets() {
  const visit = new Date(daysFromNow(7));
  visit.setHours(11, 0, 0, 0);
  setState((s) => ({ pets: [...s.pets, ...seedPets()], petId: 'p1', appointments: [...s.appointments, { clinic: 'c1', at: visit.toISOString() }] }));
}
export function signInSample() {
  signUp(SAMPLE_USER);
  addSamplePets();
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
const emptyDay = (petId: string): Daily => ({ fed: [false, false], water: 0, mood: petId === 'p1' || petId === 'p2' ? [0, 1, 0] : [-1, -1, -1] });
export const useDaily = (petId = ''): Daily => ({ ...emptyDay(petId), ...useStore().daily[dailyKey(petId)] });
export function setDaily(petId: string, patch: Partial<Daily>) {
  setState((s) => {
    const key = dailyKey(petId);
    const today = s.daily[key] ?? emptyDay(petId);
    return { daily: { [key]: { ...today, ...patch }, ...Object.fromEntries(Object.entries(s.daily).filter(([k]) => k !== key && k.endsWith(dayKey()))) } };
  });
}
