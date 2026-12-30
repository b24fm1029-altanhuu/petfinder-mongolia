import AsyncStorage from '@react-native-async-storage/async-storage';
import { type Href, useRouter } from 'expo-router';
import { useStore } from './store';

// Бүртгэлгүй үзэх горим. Зар, эмнэлэг, хуваарийг шууд үзнэ. Зар нийтлэх, бичих, амьтнаа хадгалахад л бүртгэл асууна.

const KEY = 'guest';
let guest = false;
export const isGuest = () => guest;
export async function restoreGuest() { guest = (await AsyncStorage.getItem(KEY)) === '1'; }
export function setGuest(on: boolean) {
  guest = on;
  (on ? AsyncStorage.setItem(KEY, '1') : AsyncStorage.removeItem(KEY)).catch(() => {});
}

export const AUTH = ['onboarding', 'login', 'register', 'verify'];
/** Бүртгэлгүй нээж болох дэлгэцүүд. (tabs) дотор нь: нүүр, хайх, бусад. */
const OPEN = ['map', 'pet', 'poster', 'match', 'report', 'vets', 'vaccines', 'emergency', 'ask-vet', 'food-list'];
const TABS = [undefined, 'index', 'find', 'more'];
export const openToGuests = (segments: readonly string[]) =>
  segments[0] === '(tabs)' ? TABS.includes(segments[1]) : !segments[0] || OPEN.includes(segments[0]);

export type Why = 'post' | 'write' | 'seen' | 'pets' | 'ai' | 'chats' | 'sit';
export const WHY: Record<Why, string> = {
  post: 'Зараа нийтлэхийн тулд бүртгүүлнэ. Бөглөсөн зүйл чинь хэвээр үлдэнэ.',
  write: 'Эзэнтэй нь бичилцэхийн тулд бүртгүүлнэ.',
  seen: 'Мэдээгээ эзэнд нь илгээхийн тулд бүртгүүлнэ.',
  pets: 'Амьтныхаа бүртгэлийг хадгалахын тулд бүртгүүлнэ.',
  ai: 'PET AI-аас асуухын тулд бүртгүүлнэ.',
  sit: 'Амьтнаа харуулах, бусдын амьтныг харахын тулд бүртгүүлнэ.',
  chats: 'Чатаа харахын тулд бүртгүүлнэ.',
};

/** Нэвтэрсэн бол шууд үргэлжилнэ, үгүй бол шалтгааныг нь хэлээд бүртгүүлэх дэлгэц нээнэ. */
export function useGate() {
  const router = useRouter();
  const signedIn = !!useStore().user;
  return {
    signedIn,
    /** Нэвтэрсний дараа энэ дэлгэц рүүгээ буцаж ирнэ. */
    ask: (why: Why) => { if (!signedIn) router.push({ pathname: '/register', params: { why } }); return signedIn; },
    go: (to: string, why: Why) => (signedIn ? router.push(to as Href) : router.push({ pathname: '/register', params: { why, next: to } })),
  };
}
