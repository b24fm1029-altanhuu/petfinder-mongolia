import { useEffect, useState } from 'react';
import { myId } from './session';
import { useStore } from './store';
import { run, supabase } from './supabase';

// Малын эмчээс апп дотроос асуух. Серверт идэвхтэй эмч нэмэгдэх хүртэл энэ хэсэг хаана ч харагдахгүй.

export type AppVet = { id: string; name: string };
export type Case = { id: string; body: string; photo_path: string; created_at: string; owner: string; vet: string };
export type CaseMessage = { id: number; body: string; at: string; mine: boolean };

/** Асууж болох эмч нар, мөн би өөрөө эмч эсэх. Эмчгүй бол хоосон. */
export function useAppVets() {
  const signedIn = !!useStore().user;
  const [vets, setVets] = useState<AppVet[]>([]);
  useEffect(() => {
    if (!signedIn) return setVets([]);
    run(supabase.from('vets').select('id, name')).then((r) => setVets(r as AppVet[]), () => {});
  }, [signedIn]);
  return { vets: vets.filter((v) => v.id !== myId()), iAmVet: vets.some((v) => v.id === myId()) };
}

const box = () => supabase.storage.from('vet-photos');
export async function openCase(vet: string, body: string, photo: string): Promise<string> {
  let photo_path = '';
  if (photo) {
    const bytes = Uint8Array.from(atob(photo.slice(photo.indexOf(',') + 1)), (c) => c.charCodeAt(0));
    photo_path = `${myId()}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}.jpg`;
    await run(box().upload(photo_path, bytes.buffer, { contentType: 'image/jpeg' }));
  }
  const row = await run(supabase.from('vet_cases').insert({ vet, body, photo_path }).select('id').single());
  return (row as { id: string }).id;
}
export const listCases = async () => (await run(supabase.from('vet_cases').select('*').order('created_at', { ascending: false }).limit(100))) as Case[];
export async function getCase(id: string) {
  const c = (await run(supabase.from('vet_cases').select('*').eq('id', id).maybeSingle())) as Case | null;
  const photo = c?.photo_path ? (await box().createSignedUrl(c.photo_path, 3600)).data?.signedUrl ?? '' : '';
  return c && { ...c, photo };
}
export async function listCaseMessages(id: string): Promise<CaseMessage[]> {
  const rows = (await run(supabase.from('vet_messages').select('*').eq('case_id', id).order('id').limit(300))) as { id: number; body: string; sender: string; created_at: string }[];
  return rows.map((m) => ({ id: m.id, body: m.body, at: m.created_at, mine: m.sender === myId() }));
}
export const sendCaseMessage = (case_id: string, body: string) => run(supabase.from('vet_messages').insert({ case_id, body }).select('id').single());
