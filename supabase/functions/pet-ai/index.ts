import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';
import { SYSTEM } from './prompt.ts';

// PET AI: нэвтэрсэн хүний асуултыг Claude руу дамжуулж, хариуг нь хэсэгчлэн буцаана.
// ANTHROPIC_API_KEY зөвхөн Supabase-ийн Edge Function Secrets дотор байна. Аппад, репод хэзээ ч бичихгүй.
// Асуулт, хариуг хадгалахгүй, лог руу бичихгүй.

const PERSON_LIMIT = 20;
/** Бүх хэрэглэгчийн нийт өдрийн асуулт. Мөнгө санамсаргүй дуусахаас хамгаална. */
const TOTAL_LIMIT = 300;

const env = (name: string) => Deno.env.get(name)?.trim() ?? '';
/** Өөр загвар руу шилжихдээ Secrets дотор PET_AI_MODEL нэмнэ. Аппыг өөрчлөх шаардлагагүй. */
const MODEL = env('PET_AI_MODEL') || 'claude-haiku-5-5';
const secret = () => {
  let keys: Record<string, string> = {};
  try { keys = JSON.parse(env('SUPABASE_SECRET_KEYS')); } catch { /* хуучин төсөл, эсвэл компьютер дээрх туршилт */ }
  return keys.default ?? env('SUPABASE_SERVICE_ROLE_KEY');
};
const db = createClient(env('SUPABASE_URL'), secret(), { auth: { persistSession: false, autoRefreshToken: false } });

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
  'access-control-allow-methods': 'POST, OPTIONS',
};
const fail = (error: string, status: number) => Response.json({ error }, { status, headers: CORS });

type Turn = { from: 'me' | 'ai'; text: string };
const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;

/** Аппаас ирсэн яриаг шалгаад Claude-ийн хэлбэрт оруулна. Буруу бол null. */
function toMessages(body: unknown): Anthropic.MessageParam[] | null {
  const { turns, photo = '', pet = '' } = (body ?? {}) as { turns?: Turn[]; photo?: string; pet?: string };
  if (!Array.isArray(turns) || !turns.length || turns.length > 13 || !isText(pet, 1500) || !isText(photo, 1_500_000)) return null;
  if (!turns.every((t) => t && (t.from === 'me' || t.from === 'ai') && isText(t.text, t.from === 'me' ? 1000 : 8000))) return null;
  const last = turns[turns.length - 1]!;
  if (turns[0]!.from !== 'me' || last.from !== 'me' || (!last.text.trim() && !photo)) return null;
  if (photo && !/^[A-Za-z0-9+/]+=*$/.test(photo)) return null;

  const before = turns.slice(0, -1).filter((t) => t.text.trim());
  const content: Anthropic.ContentBlockParam[] = [];
  if (photo) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: photo } });
  if (pet) content.push({ type: 'text', text: `<pet_record>\n${pet.replace(/[<>]/g, '')}\n</pet_record>` });
  content.push({ type: 'text', text: last.text.trim() || 'Энэ зургийн талаар юу хэлж чадах вэ?' });
  return [...before.map((t) => ({ role: t.from === 'me' ? 'user' as const : 'assistant' as const, content: t.text })), { role: 'user', content }];
}

function codeOf(e: unknown) {
  if (e instanceof Anthropic.APIError) {
    if (e.status === 402 || e.type === 'billing_error' || /credit balance/i.test(e.message)) return 'no_credit';
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return 'bad_key';
    if (e instanceof Anthropic.RateLimitError || e instanceof Anthropic.InternalServerError || e instanceof Anthropic.APIConnectionError) return 'busy';
  }
  return 'failed';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (req.method !== 'POST') return fail('bad_request', 405);

  // Publishable түлхүүр дангаараа платформын шалгалтыг давдаг тул хүнийг нь энд заавал шалгана.
  const token = req.headers.get('authorization')?.replace(/^Bearer /i, '') ?? '';
  const { data: { user } } = token ? await db.auth.getUser(token) : { data: { user: null } };
  if (!user) return fail('signed_out', 401);

  const apiKey = env('ANTHROPIC_API_KEY');
  if (!apiKey) return fail('no_key', 503);

  const messages = toMessages(await req.json().catch(() => null));
  if (!messages) return fail('bad_request', 400);

  const { data: left, error } = await db.rpc('ai_take', { person: user.id, person_limit: PERSON_LIMIT, total_limit: TOTAL_LIMIT });
  if (error) { console.error('ai_take', error.code); return fail('failed', 500); }
  if (left < 0) return fail(left === -1 ? 'person_limit' : 'total_limit', 429);
  const refund = () => db.rpc('ai_refund', { person: user.id }).then(() => {}, () => {});

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ulaanbaatar' });
  const stream = new Anthropic({ apiKey, timeout: 60_000, maxRetries: 1 }).messages.stream({
    model: MODEL,
    max_tokens: 6000,
    output_config: { effort: 'medium' },
    system: `${SYSTEM}\n\nToday's date in Ulaanbaatar: ${today}.`,
    messages,
  });

  // Мөр бүр нэг JSON: {"text"}, {"done", "left"} эсвэл {"error"}. Кирилл үсгийг \uXXXX болгоно:
  // хэсэг хаана ч тасарсан утсан дээр үсэг эвдрэхгүй.
  const ascii = (line: object) => JSON.stringify(line).replace(/[\u0080-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(out) {
      const say = (line: object) => { try { out.enqueue(encoder.encode(`${ascii(line)}\n`)); } catch { /* хүн дэлгэцээ хаасан */ } };
      let any = false;
      try {
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') { any = true; say({ text: event.delta.text }); }
        }
        const { stop_reason } = await stream.finalMessage();
        if (stop_reason === 'refusal') say({ error: 'refused' });
        else if (!any) { await refund(); say({ error: 'failed' }); }
        else say({ done: true, left, cut: stop_reason === 'max_tokens' });
      } catch (e) {
        const code = codeOf(e);
        console.error('claude', code, e instanceof Anthropic.APIError ? e.status : '');
        if (!any) await refund();
        say({ error: code });
      }
      try { out.close(); } catch { /* аль хэдийн хаагдсан */ }
    },
    cancel() { stream.abort(); },
  });
  return new Response(body, { headers: { ...CORS, 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' } });
});
