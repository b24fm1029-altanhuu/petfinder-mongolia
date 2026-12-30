import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { speciesName } from './format';
import { listIncomingSightings, photoUrl } from './reports';
import { myId } from './session';
import { run, supabase } from './supabase';
import type { Kind, Sighting, Species } from './types';

export type ChatInfo = {
  id: string; reportId: string | null; sitId: string | null; chosen: boolean; species: Species; owner: boolean; name: string; about: string; kind: Kind | 'sit'; photo: string; closed: boolean;
  last: string; lastAt: string; lastMine: boolean; unread: number; iBlocked: boolean; blocked: boolean;
};
export type ChatMessage = { id: number; body: string; at: string; mine: boolean };

type Row = {
  id: string; report_id: string | null; sit_id: string | null; chosen: boolean; i_own: boolean; other_name: string; report_kind: Kind | 'sit'; report_species: Species; report_name: string; report_breed: string;
  report_photo: string; report_status: string; last_body: string | null; last_at: string | null; last_mine: boolean | null; unread: number; i_blocked: boolean; blocked: boolean;
};
const fromRow = (r: Row): ChatInfo => ({
  id: r.id, reportId: r.report_id, sitId: r.sit_id, chosen: r.chosen, species: r.report_species, owner: r.i_own, name: r.other_name, about: r.report_name || r.report_breed || speciesName[r.report_species], kind: r.report_kind,
  photo: r.report_photo && photoUrl(r.report_photo), closed: r.report_status !== 'open', last: r.last_body ?? '', lastAt: r.last_at ?? '', lastMine: !!r.last_mine,
  unread: r.unread, iBlocked: r.i_blocked, blocked: r.blocked,
});

async function listChats(): Promise<ChatInfo[]> {
  const rows: Row[] = await run(supabase.rpc('my_chats'));
  return rows.map(fromRow);
}
export async function getChat(id: string): Promise<ChatInfo | null> {
  const rows: Row[] = await run(supabase.rpc('my_chats', { chat: id }));
  return rows[0] ? fromRow(rows[0]) : null;
}

/** Зарын эзэнтэй, эсвэл (эзэн нь бол) харсан хүнтэй чат нээнэ. Өмнө нээсэн байвал түүнийг буцаана. */
export async function startChat(reportId: string, sightingId?: string): Promise<string> {
  return run(supabase.rpc('start_chat', { report: reportId, sighting: sightingId ?? null }));
}

type MessageRow = { id: number; sender: string; body: string; created_at: string };
const toMessage = (m: MessageRow): ChatMessage => ({ id: m.id, body: m.body, at: m.created_at, mine: m.sender === myId() });

/** after: үүнээс хойшхи шинэ мессежүүд. 0 бол сүүлийн 200. */
export async function listMessages(chatId: string, after = 0): Promise<ChatMessage[]> {
  const rows: MessageRow[] = await run(
    supabase.from('messages').select('id, sender, body, created_at').eq('conversation_id', chatId).gt('id', after).order('id', { ascending: false }).limit(200),
  );
  return rows.map(toMessage).reverse();
}
export async function sendMessage(chatId: string, body: string): Promise<ChatMessage> {
  const row: MessageRow = await run(supabase.from('messages').insert({ conversation_id: chatId, body }).select('id, sender, body, created_at').single());
  return toMessage(row);
}
export async function setBlocked(chatId: string, value: boolean) {
  await run(supabase.rpc('set_blocked', { chat: chatId, value }));
}

/* ---------- Ирсэн зүйлс: бүх дэлгэц хамтдаа ашиглана ---------- */

type Inbox = { chats: ChatInfo[] | null; sightings: Sighting[]; error: string };
const empty: Inbox = { chats: null, sightings: [], error: '' };
let inbox = empty;
const listeners = new Set<() => void>();
const publish = (next: Inbox) => { inbox = next; listeners.forEach((l) => l()); };

export async function refreshInbox() {
  const me = myId();
  if (!me) return;
  try {
    const [chats, sightings] = await Promise.all([listChats(), listIncomingSightings()]);
    if (me === myId()) publish({ chats, sightings, error: '' });
  } catch (e) {
    if (me === myId()) publish({ ...inbox, error: (e as Error).message });
  }
}
export async function markRead(chatId: string) {
  await run(supabase.rpc('read_chat', { chat: chatId }));
  await refreshInbox();
}
export const useInbox = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => inbox, () => inbox);

/** Апп нээлттэй үед 15 секунд тутам шалгана. Апп хаалттай үеийн мэдэгдэл хараахан байхгүй. */
export function useInboxSync(signedIn: boolean) {
  useEffect(() => {
    if (!signedIn) return;
    publish(empty);
    refreshInbox();
    const timer = setInterval(() => { if (AppState.currentState === 'active') refreshInbox(); }, 15_000);
    const wake = AppState.addEventListener('change', (s) => { if (s === 'active') refreshInbox(); });
    return () => { clearInterval(timer); wake.remove(); publish(empty); };
  }, [signedIn]);
}
