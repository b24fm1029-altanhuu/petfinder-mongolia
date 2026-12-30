import type { Pet, Species, Vaccine } from './types';

// Ерөнхий хуваарь: WSAVA 2024, UC Davis-ийн удирдамж. Эцсийн хуваарийг малын эмч тогтооно.

const WEEK = 7 * 864e5;
export const ageWeeks = (pet: Pet) => (Date.now() - new Date(pet.born).getTime()) / WEEK;

const against = { dog: 'Гударга, парвовирус, халдварт гепатит', cat: 'Панлейкопени, герпес, калицивирус' };

export type Step = { from: number; to: number; age: string; title: string; text: string };
export const stepsFor = (species: Species): Step[] => [
  { from: 6, to: 16, age: '6–16 долоо хоног', title: 'Хавсарсан вакцин', text: `${against[species]}. 3–4 долоо хоног тутам давтана. Сүүлийнх нь 16 долоо хоногоос хойш.` },
  { from: 12, to: 16, age: '12–16 долоо хоног', title: 'Галзуугийн эсрэг', text: 'Эхний тарилга.' },
  { from: 26, to: 34, age: '6 сар', title: 'Хавсарсан вакцин', text: 'Давтан тарилга.' },
  { from: 52, to: 72, age: 'Эхнийхээс 1 жилийн дараа', title: 'Галзуугийн эсрэг', text: 'Давтан тарилга.' },
  { from: 72, to: Infinity, age: 'Насанд хүрсэн', title: 'Тогтмол давтана', text: 'Хавсарсан вакциныг ихэвчлэн 3 жил тутам, галзуугийнхыг 1–3 жил тутам. Хугацааг нь вакцинаас хамаарч эмч хэлнэ.' },
];

export type Preset = { name: string; kind: Vaccine['kind']; days: (weeks: number) => number };
/** Түргэн сонголт ба дараагийн өдрийн санал. Хүн өөрчилж болно. */
export const PRESETS: Preset[] = [
  { name: 'Хавсарсан вакцин', kind: 'vaccine', days: (w) => (w < 16 ? 28 : w < 26 ? Math.max(28, Math.round((26 - w) * 7)) : 365) },
  { name: 'Галзуугийн вакцин', kind: 'vaccine', days: () => 365 },
  { name: 'Туулгалт', kind: 'pill', days: () => 90 },
];

export const isDue = (v: Vaccine) => !!v.next && new Date(v.next).getTime() < Date.now() + 14 * 864e5;
