import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { configured, SUPABASE_KEY, SUPABASE_URL } from './config';
import { closeStore, getState, openStore, setState } from './store';
import { explain, isOffline, run, supabase } from './supabase';

const LAST = 'last-user';
let uid = '';
export const myId = () => uid;

const FORGET = 'sign-out-on-close';
/** «Нэвтэрсэн хэвээр» сонгоогүй бол аппыг хаагаад нээхэд бүртгэлээс гарна. Вэб дээр табыг хаахад гарна. */
export async function setKeep(keep: boolean) {
  if (keep) return AsyncStorage.removeItem(FORGET);
  await AsyncStorage.setItem(FORGET, '1');
  if (Platform.OS === 'web') sessionStorage.setItem(FORGET, '1');
}
async function forgotten() {
  if ((await AsyncStorage.getItem(FORGET)) !== '1') return false;
  return Platform.OS !== 'web' || sessionStorage.getItem(FORGET) !== '1';
}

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
  if (await forgotten()) {
    await Promise.all([AsyncStorage.multiRemove([FORGET, LAST]), supabase.auth.signOut({ scope: 'local' }).catch(() => {})]);
    return;
  }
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

/** true: и-мэйлээр ирсэн кодыг оруулж баталгаажуулна. false: шууд нэвтэрсэн. */
export async function register(input: { name: string; district: string; email: string; password: string }): Promise<boolean> {
  const { name, district, email, password } = input;
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name, district } } });
  if (error) throw explain(error);
  if (!data.user) throw explain(null);
  // Бүртгэлтэй хаяг бол сервер код явуулдаггүй, хоосон identities буцаадаг.
  if (!data.session && !data.user.identities?.length) throw explain({ code: 'user_already_exists' });
  await setKeep(true);
  if (!data.session) return true;
  await enter(data.user.id, { name, district, email });
  return false;
}

export type CodeFor = 'signup' | 'reset';
export async function sendCode(email: string, kind: CodeFor) {
  const { error } = kind === 'reset' ? await supabase.auth.resetPasswordForEmail(email) : await supabase.auth.resend({ type: 'signup', email });
  if (error) throw explain(error);
}
/** Код зөв бол апп руу оруулах функцыг буцаана: хөдөлгөөн дуусаж, хүн товч дартал хүлээнэ. */
export async function checkCode(email: string, token: string, kind: CodeFor): Promise<() => Promise<void>> {
  const { data, error } = await supabase.auth.verifyOtp({ email, token, type: kind === 'reset' ? 'recovery' : 'email' });
  if (error) throw explain(error);
  const id = data.user?.id;
  if (!id) throw explain(null);
  return async () => {
    const { name, district } = await run(supabase.from('profiles').select('name, district').eq('id', id).single());
    await setKeep(true);
    await enter(id, { name, district, email });
  };
}
export async function newPassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw explain(error);
}

let mail: boolean | undefined;
/** Сервер и-мэйлээр код явуулдаг эсэх (Supabase: Confirm email). Унтраалттай бол «Нууц үг мартсан?» харагдахгүй. */
export function useMailReady() {
  const [ready, setReady] = useState(!!mail);
  useEffect(() => {
    if (mail !== undefined || !configured) return;
    fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } }).then((r) => r.json())
      .then((r: { mailer_autoconfirm?: boolean }) => { mail = r.mailer_autoconfirm === false; setReady(mail); }).catch(() => {});
  }, []);
  return ready;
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
