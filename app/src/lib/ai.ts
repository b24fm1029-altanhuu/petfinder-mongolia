import { fetch } from 'expo/fetch';
import { useEffect, useSyncExternalStore } from 'react';
import { SUPABASE_KEY, SUPABASE_URL } from './config';
import { ageOf, formatDate, speciesName } from './format';
import { myId } from './session';
import { getState, setState, type AiTurn } from './store';
import { isOffline, supabase } from './supabase';
import type { Pet } from './types';

// PET AI. Асуултыг supabase/functions/pet-ai руу явуулна. AI-ийн түлхүүр зөвхөн серверт байна.
// Холбогдохгүй бол алдааг нь хэлнэ, бэлэн хариулт хэзээ ч үзүүлэхгүй.

const ERRORS: Record<string, string> = {
  no_key: 'PET AI хараахан холбогдоогүй байна. Апп-ын эзэн түлхүүрээ оруулсны дараа ажиллана.',
  bad_key: 'PET AI-ийн түлхүүр буруу байна. Апп-ын эзэн шалгах хэрэгтэй.',
  no_credit: 'PET AI-ийн мөнгө дууссан байна. Апп-ын эзэн цэнэглэсний дараа ажиллана.',
  person_limit: 'Өнөөдрийн 20 асуултаа ашиглачихлаа. Маргааш дахин асуугаарай.',
  total_limit: 'PET AI өнөөдөр хэт олон асуулт авлаа. Маргааш дахин оролдоно уу.',
  busy: 'PET AI одоо ачаалалтай байна. Түр хүлээгээд дахин оролдоно уу.',
  refused: 'PET AI энэ асуултад хариулах боломжгүй. Өөрөөр асуугаад үзээрэй.',
  signed_out: 'Нэвтрэлт чинь дууссан байна. Гараад дахин нэвтэрнэ үү.',
  offline: 'Интернэт холбогдохгүй байна. Шалгаад дахин оролдоно уу.',
};
export const FAILED = 'Хариу ирсэнгүй. Дахин оролдоно уу.';

type Live = { busy: boolean; text: string; left: number | null };
let live: Live = { busy: false, text: '', left: null };
const listeners = new Set<() => void>();
const publish = (next: Partial<Live>) => { live = { ...live, ...next }; listeners.forEach((l) => l()); };
export const useAi = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => live, () => live);

/** Зөвхөн хариултад хэрэгтэй зүйлс. Эзний нэр, утас, хаяг орохгүй. */
export function petRecord(p: Pet) {
  return [
    `Нэр: ${p.name}`, `Төрөл: ${speciesName[p.species]}`, p.breed && `Үүлдэр: ${p.breed}`, `Хүйс: ${p.sex}`, `Нас: ${ageOf(p.born)}`, `Жин: ${p.weight} кг`,
    p.allergy && `Харшил: ${p.allergy}`, p.history && `Өвчний түүх: ${p.history}`,
    ...p.vaccines.slice(0, 8).map((v) => `${v.kind === 'pill' ? 'Туулгалт' : 'Вакцин'}: ${v.name}, хийсэн ${formatDate(v.date)}${v.next ? `, дараагийнх ${formatDate(v.next)}` : ''}`),
  ].filter(Boolean).join('\n').slice(0, 1500);
}

/** Сүүлийн яриаг илгээнэ. Хариу ирээгүй асуултыг алгасна. */
function history(turns: AiTurn[]) {
  const last = turns.filter((t, i) => i === turns.length - 1 || !t.failed).slice(-13);
  while (last[0]?.from === 'ai') last.shift();
  return last.map(({ from, text }) => ({ from, text: text || 'Зураг илгээсэн.' }));
}

async function stream(turns: AiTurn[], pet: Pet | undefined, onText: (text: string) => void) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error('signed_out');
  const abort = new AbortController();
  let timer = setTimeout(() => abort.abort(), 60_000);
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/pet-ai`, {
      method: 'POST', signal: abort.signal,
      headers: { authorization: `Bearer ${data.session.access_token}`, apikey: SUPABASE_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ turns: history(turns), photo: turns.at(-1)?.photo?.replace(/^data:[^,]*,/, ''), pet: pet && petRecord(pet) }),
    });
    if (!res.ok || !res.body) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? 'failed');
    const reader = res.body.getReader();
    let rest = '';
    for (;;) {
      const { done, value } = await reader.read();
      clearTimeout(timer);
      if (done) throw new Error('failed'); // «done» мөр ирэлгүй тасарсан
      timer = setTimeout(() => abort.abort(), 60_000);
      for (const byte of value) rest += String.fromCharCode(byte); // сервер зөвхөн ASCII илгээнэ
      const lines = rest.split('\n');
      rest = lines.pop()!;
      for (const line of lines) {
        const row = JSON.parse(line) as { text?: string; done?: boolean; left?: number; error?: string };
        if (row.error) throw new Error(row.error);
        if (row.text) onText(row.text);
        if (row.done) return row.left ?? null;
      }
    }
  } finally {
    clearTimeout(timer);
  }
}

/** Асуултыг илгээнэ. Дэлгэцээс гарсан ч хариу нь ярианд нэмэгдэнэ. */
export async function ask(question: { text: string; photo?: string }) {
  if (live.busy) return;
  const person = myId();
  const mine = () => myId() === person;
  publish({ busy: true, text: '' });
  setState((s) => ({ ai: [...s.ai, { from: 'me' as const, ...question }].slice(-40) }));
  const { ai, settings, pets, petId } = getState();
  const pet = settings.aiPet ? pets.find((p) => p.id === petId) ?? pets[0] : undefined;
  try {
    let answer = '';
    const left = await stream(ai, pet, (t) => { answer += t; if (mine()) publish({ text: answer }); });
    if (mine()) { setState((s) => ({ ai: [...s.ai, { from: 'ai' as const, text: answer.trim() }] })); publish({ left }); }
  } catch (e) {
    const code = isOffline(e) ? 'offline' : (e as Error).message;
    if (mine()) setState((s) => ({ ai: s.ai.map((t, i) => (i === s.ai.length - 1 && t.from === 'me' ? { ...t, failed: ERRORS[code] ?? FAILED } : t)) }));
  }
  publish({ busy: false, text: '' });
}

/** Хариу аваагүй (алдаа гарсан, эсвэл апп хаагдсан) сүүлийн асуултыг дахин илгээнэ. */
export function retry() {
  const last = getState().ai.at(-1);
  if (live.busy || last?.from !== 'me') return;
  setState((s) => ({ ai: s.ai.slice(0, -1) }));
  ask({ text: last.text, photo: last.photo });
}

/** Түлхүүр орсон эсэхийг хоосон хүсэлтээр шалгана: асуулт тоологдохгүй, мөнгө гарахгүй. */
async function aiMissing(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error('signed_out');
  const res = await fetch(`${SUPABASE_URL}/functions/v1/pet-ai`, {
    method: 'POST', body: '{}',
    headers: { authorization: `Bearer ${data.session.access_token}`, apikey: SUPABASE_KEY, 'content-type': 'application/json' },
  });
  const { error } = (await res.json()) as { error?: string };
  if (error !== 'no_key' && error !== 'bad_request') throw new Error(error);
  return error === 'no_key';
}

let ready: boolean | null = null;
const watchers = new Set<() => void>();
/** PET AI холбогдсон эсэх. null: хараахан мэдэхгүй. Холбогдсон гэж мэдсэний дараа дахин асуухгүй. */
export function useAiReady() {
  const value = useSyncExternalStore((l) => { watchers.add(l); return () => watchers.delete(l); }, () => ready, () => ready);
  useEffect(() => {
    if (!ready) aiMissing().then((missing) => { ready = !missing; watchers.forEach((l) => l()); }, () => {});
  }, []);
  return value;
}
