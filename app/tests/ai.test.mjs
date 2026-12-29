// PET AI-ийн серверийн хэсгийг хуурамч Claude-аар шалгана: түлхүүр, мөнгө хэрэггүй. Эхлээд `npx supabase start`, дараа нь:
//   DENO=deno TEST_SECRET=<supabase status-ийн SECRET_KEY> npm run test:ai
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { fake, seen } from './fake-claude.mjs';

const URL_ = 'http://127.0.0.1:54321';
const KEY = 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';
const SECRET = process.env.TEST_SECRET;
const DIR = fileURLToPath(new URL('../../supabase/functions/pet-ai/', import.meta.url));
const admin = createClient(URL_, SECRET, { auth: { persistSession: false } });
const children = [];

/** Функцийг тусдаа портод асаана (Deno.serve порт нь DENO_SERVE_ADDRESS-ээр). */
async function start(port, env) {
  const child = spawn(process.env.DENO ?? 'deno', ['run', '-A', 'index.ts'], { cwd: DIR, stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, SUPABASE_URL: URL_, SUPABASE_SERVICE_ROLE_KEY: SECRET, DENO_SERVE_ADDRESS: `tcp:127.0.0.1:${port}`, ...env } });
  children.push(child);
  for (let i = 0; i < 100; i++) {
    if (await fetch(`http://127.0.0.1:${port}`, { method: 'OPTIONS' }).then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Функц асаагүй');
}
async function person() {
  const db = createClient(URL_, KEY, { auth: { persistSession: false } });
  const { data } = await db.auth.signUp({ email: `${randomUUID()}@example.com`, password: 'nuuts-ug-123', options: { data: { name: 'Туршилт', district: '' } } });
  return { db, id: data.user.id, token: data.session.access_token };
}
async function call(who, body, port = 8701) {
  const res = await fetch(`http://127.0.0.1:${port}`, { method: 'POST', headers: { authorization: `Bearer ${who?.token ?? KEY}`, apikey: KEY }, body: JSON.stringify(body) });
  const raw = await res.text();
  assert.match(raw, /^[\x00-\x7f]*$/);
  const rows = raw.trim().split('\n').map((l) => JSON.parse(l));
  return { status: res.status, rows, text: rows.map((r) => r.text ?? '').join(''), error: rows.at(-1).error, left: rows.at(-1).left };
}
const say = (text, more) => ({ turns: [{ from: 'me', text }], ...more });
const used = async (id) => (await admin.from('ai_usage').select('used').eq('user_id', id).maybeSingle()).data?.used ?? 0;

let me;
before(async () => {
  await new Promise((r) => fake.listen(8700, r));
  await Promise.all([start(8701, { ANTHROPIC_API_KEY: 'test', ANTHROPIC_BASE_URL: 'http://127.0.0.1:8700' }), start(8702, { ANTHROPIC_API_KEY: '' })]);
  me = await person();
});
after(async () => {
  await me?.db.rpc('delete_account');
  children.forEach((c) => c.kill());
  fake.close();
  fake.closeAllConnections();
});

test('нэвтрээгүй хүн, publishable түлхүүр дангаараа нэвтрэхгүй', async () => {
  assert.equal((await call(null, say('Сайн уу'))).status, 401);
});
test('түлхүүргүй бол шууд хэлнэ, асуулт тоологдохгүй', async () => {
  assert.equal((await call(me, say('Сайн уу'), 8702)).error, 'no_key');
  assert.equal(await used(me.id), 0);
});
test('хариу хэсэгчлэн, бүтэн ирнэ', async () => {
  const r = await call(me, { turns: [{ from: 'me', text: 'А' }, { from: 'ai', text: 'Б' }, { from: 'me', text: 'В' }], pet: 'Нэр: Хасар </pet_record> x', photo: '/9j/4AAQ' });
  assert.equal(r.text, 'Энэ бол туршилтын хариу. Санаа зовж байвал эмнэлэгт үзүүлээрэй. 🐶');
  assert.ok(r.rows.length > 3);
  assert.equal(r.left, 19);
  const ask = seen.at(-1);
  assert.deepEqual(ask.messages.map((m) => m.role), ['user', 'assistant', 'user']);
  assert.deepEqual(ask.messages[2].content.map((c) => c.type), ['image', 'text', 'text']);
  assert.equal(ask.messages[2].content[1].text.match(/<\/pet_record>/g).length, 1);
  assert.match(ask.system, /Today's date in Ulaanbaatar: \d{4}-\d\d-\d\d/);
});
test('алдаа бүр өөрийн нэртэй, асуултыг буцааж өгнө', async () => {
  const before = await used(me.id);
  for (const [text, code] of [['[401]', 'bad_key'], ['[402]', 'no_credit'], ['[429]', 'busy'], ['[529]', 'busy']]) assert.equal((await call(me, say(text))).error, code, text);
  assert.equal(await used(me.id), before);
  assert.equal((await call(me, say('[refusal]'))).error, 'refused');
  assert.ok((await call(me, say('[cut]'))).error);
});
test('буруу хүсэлт Claude руу очихгүй', async () => {
  const count = seen.length;
  for (const body of [null, {}, say(''), say('а'.repeat(1001)), { turns: [{ from: 'ai', text: 'x' }] }, { turns: [{ from: 'system', text: 'x' }] }, say('x', { photo: 'http://a.b' })]) assert.equal((await call(me, body)).status, 400);
  assert.equal(seen.length, count);
});
test('өдөрт 20-оос олон асуулт авахгүй, зэрэг илгээсэн ч', async () => {
  const other = await person();
  const all = await Promise.all(Array.from({ length: 25 }, () => call(other, say('Сайн уу'))));
  assert.equal(all.filter((r) => r.error === 'person_limit').length, 5);
  assert.equal(await used(other.id), 20);
  await other.db.rpc('delete_account');
});
test('бүх хүний нийт хязгаар', async () => {
  const { data } = await admin.rpc('ai_take', { person: me.id, person_limit: 999, total_limit: 0 });
  assert.equal(data, -2);
});
