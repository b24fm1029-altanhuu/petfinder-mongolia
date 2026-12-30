import { photoUrl, uploadPetPhoto } from './reports';
import { formatDate, formatTime, shortDate } from './format';
import { myId } from './session';
import { run, supabase } from './supabase';
import type { Species } from './types';

// Амьтнаа түр харуулах зар. Эрх, хязгаар нь supabase/migrations/…_sitting.sql дотор.

export type SitMode = 'home' | 'away' | 'any';
export const MODES: readonly (readonly [SitMode, string])[] = [['home', 'Манай гэрт'], ['away', 'Харах хүний гэрт'], ['any', 'Аль нь ч болно']];
/** Бусдад харуулах хэлбэр: «манай» гэвэл хэний гэр нь ойлгомжгүй. */
export const modeText: Record<SitMode, string> = { home: 'Эзний гэрт', away: 'Харах хүний гэрт', any: 'Эзний эсвэл харах хүний гэрт' };

export type SitInfo = { species: Species; name: string; mode: SitMode; district: string; startAt: string; endAt: string; note: string };
export type Sit = SitInfo & { id: string; photo: string; status: 'open' | 'agreed' | 'closed'; over: boolean; mine: boolean; chosen: boolean };

type Row = {
  id: string; owner: string; sitter: string | null; species: Species; pet_name: string; photo_path: string; mode: SitMode; district: string;
  start_at: string; end_at: string; note: string; status: Sit['status'];
};
const fromRow = (r: Row): Sit => ({
  id: r.id, species: r.species, name: r.pet_name, mode: r.mode, district: r.district, startAt: r.start_at, endAt: r.end_at, note: r.note,
  photo: r.photo_path && photoUrl(r.photo_path), status: r.status, over: new Date(r.end_at).getTime() <= Date.now(),
  mine: r.owner === myId(), chosen: r.sitter === myId(),
});

/** Нээлттэй зарууд (удахгүй эхлэх нь эхэндээ) ба миний зарууд. */
export async function listSits(): Promise<{ open: Sit[]; mine: Sit[] }> {
  const [open, mine]: [Row[], Row[]] = await Promise.all([
    run(supabase.from('sits').select('*').eq('status', 'open').gt('end_at', new Date().toISOString()).neq('owner', myId()).order('start_at').limit(200)),
    run(supabase.from('sits').select('*').or(`owner.eq.${myId()},sitter.eq.${myId()}`).order('created_at', { ascending: false }).limit(50)),
  ]);
  return { open: open.map(fromRow), mine: mine.map(fromRow) };
}
export async function getSit(id: string): Promise<Sit | null> {
  const row: Row | null = await run(supabase.from('sits').select('*').eq('id', id).maybeSingle());
  return row && fromRow(row);
}
export async function createSit(s: SitInfo, photo: string): Promise<string> {
  const photo_path = photo.startsWith('data:') ? await uploadPetPhoto(photo) : '';
  const row: { id: string } = await run(supabase.from('sits').insert({
    species: s.species, pet_name: s.name, mode: s.mode, district: s.district, start_at: s.startAt, end_at: s.endAt, note: s.note, photo_path,
  }).select('id').single());
  return row.id;
}
export const startSitChat = (id: string): Promise<string> => run(supabase.rpc('start_sit_chat', { sit: id }));
export const pickSitter = (chat: string) => run(supabase.rpc('pick_sitter', { chat }));
export const setSitOpen = (id: string, value: boolean) => run(supabase.rpc('set_sit_open', { sit: id, value }));

export type Reason = 'scam' | 'cruelty' | 'rude' | 'fake' | 'other';
export const reportPerson = (why: Reason, target: { sit: string } | { chat: string }) => run(supabase.rpc('report_person', { why, ...target }));

export const hasPhone = (text: string) => /\d{4}[ -]?\d{4}/.test(text);

/** «01.03, 09:00 – 18:00» эсвэл «01.03 – 01.06 (3 хоног)» */
export function sitWhen({ startAt, endAt }: Pick<SitInfo, 'startAt' | 'endAt'>) {
  if (formatDate(startAt) === formatDate(endAt)) return `${shortDate(startAt)}, ${formatTime(startAt)} – ${formatTime(endAt)}`;
  const days = Math.max(1, Math.round((new Date(endAt).getTime() - new Date(startAt).getTime()) / 864e5));
  return `${shortDate(startAt)} – ${shortDate(endAt)} (${days} хоног)`;
}
