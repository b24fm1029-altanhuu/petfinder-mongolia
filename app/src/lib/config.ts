// Supabase төслийн хаяг ба publishable түлхүүр. Энэ хоёр нууц биш: хамгаалалт нь серверийн
// row level security-д байдаг (supabase/migrations). Secret, service_role түлхүүрийг ЭНД ХЭЗЭЭ Ч БИЧИХГҮЙ.
const LIVE_URL = 'https://fnbiplrgvnnspwtduzfp.supabase.co';
const LIVE_KEY = 'sb_publishable_qSV4OVT8ZOX4JJCzpW2AZQ_1Wf6OuMu';

export const SUPABASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL || LIVE_URL).trim();
export const SUPABASE_KEY = (process.env.EXPO_PUBLIC_SUPABASE_KEY || LIVE_KEY).trim();
export const configured = !!SUPABASE_URL && !!SUPABASE_KEY;
