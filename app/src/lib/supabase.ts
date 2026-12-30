import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { configured, SUPABASE_KEY, SUPABASE_URL } from './config';

/** Муу сүлжээнд дэлгэц мөнхөд эргэлдэхгүйн тулд 20 секунд хүлээгээд болино. */
async function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit) {
  const abort = new AbortController();
  const stop = () => abort.abort();
  init?.signal?.addEventListener('abort', stop);
  const timer = setTimeout(stop, 20_000);
  try {
    return await fetch(input, { ...init, signal: abort.signal });
  } finally {
    clearTimeout(timer);
    init?.signal?.removeEventListener('abort', stop);
  }
}

export const supabase = createClient(configured ? SUPABASE_URL : 'http://localhost', configured ? SUPABASE_KEY : 'none', {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  global: { fetch: fetchWithTimeout },
});

if (configured && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

const MESSAGES: Record<string, string> = {
  too_many: 'Хэт олон удаа илгээлээ. Түр хүлээгээд дахин оролдоно уу.',
  closed: 'Энэ зар хаагдсан байна.',
  bad_dates: 'Огноогоо шалгана уу.',
  blocked: 'Энэ хүнтэй бичилцэх боломжгүй.',
  not_found: 'Зар олдсонгүй. Устсан байж магадгүй.',
  invalid_credentials: 'И-мэйл эсвэл нууц үг буруу байна.',
  user_already_exists: 'Энэ и-мэйл бүртгэлтэй байна. «Нэвтрэх» дээр дарна уу.',
  email_exists: 'Энэ и-мэйл бүртгэлтэй байна. «Нэвтрэх» дээр дарна уу.',
  weak_password: 'Нууц үг хэт амархан байна. Өөр үг сонгоно уу.',
  email_address_invalid: 'И-мэйл хаягаа шалгана уу.',
  validation_failed: 'И-мэйл хаягаа шалгана уу.',
  email_not_confirmed: 'И-мэйлээ баталгаажуулаагүй байна. Ирсэн захидлаа нээнэ үү.',
  over_request_rate_limit: 'Хэт олон удаа оролдлоо. Хэдэн минутын дараа дахин оролдоно уу.',
  over_email_send_rate_limit: 'Одоогоор шинэ бүртгэл авах боломжгүй байна. Нэг цагийн дараа оролдоно уу.',
  otp_expired: 'Код буруу, эсвэл хугацаа нь дууссан.',
  same_password: 'Өмнөхөөсөө өөр нууц үг сонгоно уу.',
  42501: 'Энэ үйлдлийг хийх боломжгүй.',
};

export const isOffline = (e: unknown) =>
  isAuthRetryableFetchError(e) || /network request failed|failed to fetch|fetch failed|load failed|abort|timed? ?out/i.test(String((e as Error)?.message ?? e));

/** Серверийн алдааг ойлгомжтой монгол өгүүлбэр болгоно. */
export function explain(e: unknown): Error {
  const { code, message } = (e ?? {}) as { code?: string; message?: string };
  if (isOffline(e)) return new Error('Интернэт холбогдохгүй байна. Шалгаад дахин оролдоно уу.');
  return Object.assign(new Error(MESSAGES[message ?? ''] ?? MESSAGES[code ?? ''] ?? 'Алдаа гарлаа. Дахин оролдоно уу.'), { code });
}

/** Хариу нь алдаатай бол монгол алдаа шиднэ, эс бөгөөс өгөгдлийг нь буцаана. */
export async function run<T>(query: PromiseLike<{ data: T; error: unknown }>): Promise<NonNullable<T>> {
  const { data, error } = await query;
  if (error) throw explain(error);
  return data as NonNullable<T>;
}
