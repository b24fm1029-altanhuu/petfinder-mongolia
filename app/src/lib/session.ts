import AsyncStorage from '@react-native-async-storage/async-storage';
import { configured } from './config';
import { closeStore, getState, openStore, setState } from './store';
import { explain, isOffline, run, supabase } from './supabase';

const LAST = 'last-user';
let uid = '';
export const myId = () => uid;

async function enter(id: string, seed?: { name: string; district: string; email: string }) {
  uid = id;
  await AsyncStorage.setItem(LAST, id);
  await openStore(id, seed);
}

async function leave() {
  uid = '';
  await AsyncStorage.removeItem(LAST);
  await closeStore();
}

/** Апп нээгдэхэд өмнөх нэвтрэлтийг сэргээнэ. Интернэтгүй үед ч бүртгэлээс гаргахгүй. */
export async function restoreSession() {
  if (!configured) return;
  const { data, error } = await supabase.auth.getSession();
  const id = data.session?.user.id ?? (error && isOffline(error) ? await AsyncStorage.getItem(LAST) : null);
  if (id) {
    await enter(id);
    refreshProfile().catch(() => {});
  }
  // Өөр газраас гарсан, эсвэл нэвтрэлт хүчингүй болсон үед.
  supabase.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT' && uid) setTimeout(leave, 0); });
}

async function refreshProfile() {
  const id = uid;
  const [{ name, district }, { data }] = await Promise.all([
    run(supabase.from('profiles').select('name, district').eq('id', id).single()),
    supabase.auth.getSession(),
  ]);
  const user = getState().user;
  if (user && uid === id) setState({ user: { ...user, name, district: district || user.district, email: data.session?.user.email ?? user.email } });
}

export async function register(input: { name: string; district: string; email: string; password: string }) {
  const { name, district, email, password } = input;
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name, district } } });
  if (error) throw explain(error);
  if (!data.session || !data.user) throw new Error('И-мэйл рүү чинь захидал явууллаа. Түүн дэх холбоосыг дараад нэвтэрнэ үү.');
  await enter(data.user.id, { name, district, email });
}

export async function login(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw explain(error);
  const { name, district } = await run(supabase.from('profiles').select('name, district').eq('id', data.user.id).single());
  await enter(data.user.id, { name, district, email });
}

export async function logout() {
  await leave();
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
}

export async function saveProfile(name: string, district: string) {
  await run(supabase.from('profiles').update({ name, district }).eq('id', uid).select('id'));
}

/** Зургууд, дараа нь бүртгэл, зар, чат бүгд серверээс устана. */
export async function deleteAccount() {
  for (const bucket of ['pet-photos', 'vet-photos']) {
    const box = supabase.storage.from(bucket);
    for (;;) {
      const files = await run(box.list(uid, { limit: 100 }));
      if (!files.length) break;
      const gone = await run(box.remove(files.map((f) => `${uid}/${f.name}`)));
      if (!gone.length) throw new Error('Зургуудыг устгаж чадсангүй. Дахин оролдоно уу.');
    }
  }
  await run(supabase.rpc('delete_account'));
  await logout();
}
