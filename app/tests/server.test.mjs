// Серверийн хамгаалалтыг хоёр, гурван өөр бүртгэлээр шалгана. Компьютер дээрх Supabase дээр л ажиллуулна:
//   npx supabase start
//   npm run test:server
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { createClient } from '@supabase/supabase-js';

const URL = process.env.TEST_SUPABASE_URL ?? 'http://127.0.0.1:54321';
const KEY = process.env.TEST_SUPABASE_KEY ?? 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH'; // CLI-ийн бүх компьютер дээр ижил туршилтын түлхүүр
const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQEAYABgAAD/2Q==', 'base64');

const people = [];
async function person(name) {
  const db = createClient(URL, KEY, { auth: { persistSession: false } });
  const { data, error } = await db.auth.signUp({ email: `${randomUUID()}@example.com`, password: 'nuuts-ug-123', options: { data: { name, district: 'Хан-Уул' } } });
  assert.ifError(error);
  people.push({ db, id: data.user.id });
  return people.at(-1);
}
const ok = ({ data, error }) => { assert.equal(error, null, error?.message); return data; };
const denied = ({ error }) => assert.ok(error, 'Энэ үйлдэл хориглогдох ёстой');
const report = (who, extra = {}) => ({
  kind: 'lost', species: 'dog', name: 'Хасар', place: 'Зайсан', photo_path: `${who.id}/a.jpg`,
  latitude: 47.8908123, longitude: 106.9142987, last_seen_at: new Date().toISOString(), ...extra,
});
const post = async (who, extra) => ok(await who.db.from('reports').insert(report(who, extra)).select().single());

let owner, friend, stranger, lost;
before(async () => {
  [owner, friend, stranger] = await Promise.all(['Эзэн', 'Найз', 'Танихгүй'].map(person));
  lost = await post(owner);
});

// Туршилтын бүртгэл, зураг, зарыг үлдээхгүй.
after(async () => {
  for (const { db, id } of people) {
    const files = (await db.storage.from('pet-photos').list(id)).data ?? [];
    if (files.length) await db.storage.from('pet-photos').remove(files.map((f) => `${id}/${f.name}`));
    await db.rpc('delete_account');
  }
});

test('нэвтрээгүй хүн юу ч харахгүй', async () => {
  const anon = createClient(URL, KEY, { auth: { persistSession: false } });
  for (const t of ['profiles', 'reports', 'sightings', 'conversations', 'messages', 'blocks']) denied(await anon.from(t).select());
  denied(await anon.rpc('my_chats'));
  denied(await anon.rpc('start_chat', { report: lost.id }));
  denied(await anon.storage.from('pet-photos').upload(`${owner.id}/x.jpg`, JPEG, { contentType: 'image/jpeg' }));
});

test('бүртгэлгүй хүн нээлттэй зарыг л, эзэнгүй, 1 км бүдгэрсэн байршилтай харна', async () => {
  const anon = createClient(URL, KEY, { auth: { persistSession: false } });
  const area = { south: 47.8, north: 48, west: 106.8, east: 107 };
  const shut = await post(owner);
  ok(await owner.db.rpc('close_report', { report: shut.id }));
  const rows = ok(await anon.rpc('guest_reports', area));
  const row = rows.find((r) => r.id === lost.id);
  assert.deepEqual([row.latitude, row.longitude], [47.89, 106.91]);
  for (const key of ['owner', 'status', 'created_at', 'shared']) assert.ok(!(key in row));
  assert.ok(!rows.some((r) => r.id === shut.id));
  assert.deepEqual(ok(await anon.rpc('guest_reports', { ...area, one: lost.id })).map((r) => r.id), [lost.id]);
  assert.equal(ok(await anon.rpc('guest_reports', { ...area, one: shut.id })).length, 0);
  assert.equal(ok(await anon.rpc('guest_reports', { ...area, south: null })).length, 0);
  for (const t of ['vets', 'vet_cases', 'vet_messages', 'ai_usage']) denied(await anon.from(t).select());
  for (const fn of ['reunited_pets', 'my_chats', 'delete_account']) denied(await anon.rpc(fn));
});

test('эмч: хэн ч өөрийгөө эмч болгож чадахгүй, эмчгүй үед асуулт илгээгдэхгүй', async () => {
  denied(await friend.db.from('vets').insert({ id: friend.id, name: 'Хуурамч эмч' }));
  denied(await owner.db.from('vet_cases').insert({ vet: friend.id, body: 'x' }));
  denied(await owner.db.from('vet_cases').insert({ vet: stranger.id, body: 'x', owner: friend.id }));
});

const SECRET = process.env.TEST_SECRET; // эмч нэмэх эрхтэй түлхүүр, зөвхөн компьютер дээрх Supabase-д
test('эмч: асуулт, зураг, хариуг хоёр талаас өөр хүн харахгүй', { skip: !SECRET }, async () => {
  const admin = createClient(URL, SECRET, { auth: { persistSession: false } });
  const vet = await person('Эмч');
  ok(await admin.from('vets').insert({ id: vet.id, name: 'Туршилтын эмч' }));
  assert.ok(ok(await owner.db.from('vets').select('id, name')).some((v) => v.id === vet.id));
  const path = `${owner.id}/${randomUUID()}.jpg`;
  ok(await owner.db.storage.from('vet-photos').upload(path, JPEG, { contentType: 'image/jpeg' }));
  const c = ok(await owner.db.from('vet_cases').insert({ vet: vet.id, body: 'Бөөлжсөн', photo_path: path }).select().single());
  denied(await friend.db.from('vet_cases').insert({ vet: vet.id, body: 'x', photo_path: path }));
  assert.equal(ok(await vet.db.from('vet_cases').select()).length, 1);
  ok(await vet.db.from('vet_messages').insert({ case_id: c.id, body: 'Хэзээнээс?' }));
  ok(await owner.db.from('vet_messages').insert({ case_id: c.id, body: 'Өглөөнөөс' }));
  assert.equal(ok(await owner.db.from('vet_messages').select()).length, 2);
  ok(await vet.db.storage.from('vet-photos').download(path));
  for (const who of [friend, stranger]) {
    assert.equal(ok(await who.db.from('vet_cases').select()).length, 0);
    assert.equal(ok(await who.db.from('vet_messages').select()).length, 0);
    denied(await who.db.from('vet_messages').insert({ case_id: c.id, body: 'x' }));
    denied(await who.db.storage.from('vet-photos').download(path));
  }
  assert.notEqual((await fetch(owner.db.storage.from('vet-photos').getPublicUrl(path).data.publicUrl)).status, 200);
  denied(await vet.db.from('vet_cases').update({ body: 'x' }).eq('id', c.id));
  ok(await admin.from('vets').update({ active: false }).eq('id', vet.id));
  denied(await owner.db.from('vet_cases').insert({ vet: vet.id, body: 'x' }));
  await owner.db.storage.from('vet-photos').remove([path]);
});

test('зар бусдад харагдана, байршил бүдгэрсэн байна', async () => {
  const seen = ok(await friend.db.from('reports').select().eq('id', lost.id).single());
  assert.equal(seen.latitude, 47.891);
  assert.equal(seen.longitude, 106.914);
});

test('бусдын зарыг өөрчилж, устгаж, хааж чадахгүй', async () => {
  denied(await friend.db.from('reports').update({ name: 'x' }).eq('id', lost.id));
  ok(await friend.db.from('reports').delete().eq('id', lost.id));
  denied(await friend.db.rpc('close_report', { report: lost.id }));
  denied(await friend.db.from('reports').insert({ ...report(friend), owner: owner.id }));
  denied(await friend.db.from('reports').insert({ ...report(friend), photo_path: `${owner.id}/a.jpg` }));
  assert.equal(ok(await owner.db.from('reports').select().eq('id', lost.id)).length, 1);
});

test('профайл зөвхөн өөрт нь харагдана', async () => {
  const rows = ok(await friend.db.from('profiles').select());
  assert.deepEqual(rows.map((r) => r.id), [friend.id]);
  ok(await friend.db.from('profiles').update({ name: 'Хулгайч' }).eq('id', owner.id));
  assert.equal(ok(await owner.db.from('profiles').select().single()).name, 'Эзэн');
});

test('харсан мэдээ зөвхөн эзэн, илгээгч хоёрт харагдана', async () => {
  ok(await friend.db.from('sightings').insert({ report_id: lost.id, place: 'Буудал', seen_at: new Date().toISOString() }));
  assert.equal(ok(await owner.db.from('sightings').select().eq('report_id', lost.id)).length, 1);
  assert.equal(ok(await friend.db.from('sightings').select().eq('report_id', lost.id)).length, 1);
  assert.equal(ok(await stranger.db.from('sightings').select().eq('report_id', lost.id)).length, 0);
  denied(await stranger.db.from('sightings').insert({ report_id: lost.id, reporter: friend.id, place: 'x', seen_at: new Date().toISOString() }));
});

test('чат: хоёр хүн бичилцэнэ, гурав дахь нь уншиж, бичиж чадахгүй', async () => {
  const chat = ok(await friend.db.rpc('start_chat', { report: lost.id }));
  assert.equal(ok(await friend.db.rpc('start_chat', { report: lost.id })), chat);
  ok(await friend.db.from('messages').insert({ conversation_id: chat, body: 'Би харсан' }));
  const [row] = ok(await owner.db.rpc('my_chats'));
  assert.deepEqual([row.id, row.other_name, row.unread, row.last_body, row.i_own], [chat, 'Найз', 1, 'Би харсан', true]);
  ok(await owner.db.rpc('read_chat', { chat }));
  assert.equal(ok(await owner.db.rpc('my_chats'))[0].unread, 0);
  ok(await owner.db.from('messages').insert({ conversation_id: chat, body: 'Хаана?' }));
  assert.equal(ok(await friend.db.rpc('my_chats', { chat }))[0].unread, 1);

  assert.equal(ok(await stranger.db.from('messages').select()).length, 0);
  assert.equal(ok(await stranger.db.rpc('my_chats', { chat })).length, 0);
  denied(await stranger.db.from('messages').insert({ conversation_id: chat, body: 'x' }));
  denied(await friend.db.from('messages').insert({ conversation_id: chat, sender: owner.id, body: 'x' }));
  denied(await friend.db.from('messages').delete().eq('conversation_id', chat));
  denied(await stranger.db.rpc('set_blocked', { chat, value: true }));
  denied(await stranger.db.from('conversations').select());

  ok(await owner.db.rpc('set_blocked', { chat, value: true }));
  denied(await friend.db.from('messages').insert({ conversation_id: chat, body: 'x' }));
  denied(await friend.db.from('sightings').insert({ report_id: lost.id, place: 'x', seen_at: new Date().toISOString() }));
  ok(await owner.db.rpc('set_blocked', { chat, value: false }));
  ok(await friend.db.from('messages').insert({ conversation_id: chat, body: 'Баярлалаа' }));
});

test('эзэн нь харсан хүнтэйгээ чат нээнэ, өөрөө өөртэйгөө биш', async () => {
  const mine = await post(owner);
  denied(await owner.db.rpc('start_chat', { report: mine.id }));
  ok(await stranger.db.from('sightings').insert({ report_id: mine.id, place: 'Гүүр', seen_at: new Date().toISOString() }));
  const [s] = ok(await owner.db.from('sightings').select().eq('report_id', mine.id));
  const chat = ok(await owner.db.rpc('start_chat', { report: mine.id, sighting: s.id }));
  assert.equal(ok(await stranger.db.rpc('start_chat', { report: mine.id })), chat);
  denied(await owner.db.rpc('start_chat', { report: lost.id, sighting: s.id }));
});

test('хаагдсан зар жагсаалтаас алга болж, шинэ чат нээгдэхгүй', async () => {
  const r = await post(owner);
  ok(await friend.db.rpc('start_chat', { report: r.id }));
  ok(await owner.db.rpc('close_report', { report: r.id }));
  assert.equal(ok(await stranger.db.from('reports').select().eq('id', r.id)).length, 0);
  assert.equal(ok(await friend.db.from('reports').select().eq('id', r.id)).length, 1);
  denied(await stranger.db.rpc('start_chat', { report: r.id }));
});

test('«Гэртээ харьсан» жагсаалтад зөвхөн эзэн нь зөвшөөрсөн амьтан, байршилгүй гарна', async () => {
  const [quiet, happy] = [await post(owner), await post(owner)];
  denied(await friend.db.rpc('close_report', { report: happy.id, share: true }));
  ok(await owner.db.rpc('close_report', { report: quiet.id }));
  ok(await owner.db.rpc('close_report', { report: happy.id, share: true }));
  const rows = ok(await stranger.db.rpc('reunited_pets'));
  assert.ok(rows.some((r) => r.id === happy.id));
  assert.ok(!rows.some((r) => r.id === quiet.id));
  for (const key of ['owner', 'latitude', 'longitude', 'place', 'description']) assert.ok(!(key in rows[0]));
  denied(await createClient(URL, KEY, { auth: { persistSession: false } }).rpc('reunited_pets'));
  denied(await owner.db.from('reports').insert({ ...report(owner), shared: true }));
});

const sitting = (extra = {}) => ({
  species: 'dog', pet_name: 'Хасар', mode: 'home', district: 'Хан-Уул', note: 'Өдөрт 2 удаа хоол',
  start_at: new Date(Date.now() + 864e5).toISOString(), end_at: new Date(Date.now() + 3 * 864e5).toISOString(), ...extra,
});

test('харуулах зар: бүртгэлгүй хүнд харагдахгүй, буруу зар орохгүй', async () => {
  const anon = createClient(URL, KEY, { auth: { persistSession: false } });
  for (const t of ['sits', 'complaints']) denied(await anon.from(t).select());
  denied(await anon.rpc('start_sit_chat', { sit: randomUUID() }));
  denied(await anon.rpc('report_person', { why: 'scam', sit: randomUUID() }));
  const add = (extra) => owner.db.from('sits').insert(sitting(extra));
  for (const note of ['Утас 99112233', 'Залгаарай 9911 2233', '9911-2233']) denied(await add({ note }));
  denied(await add({ end_at: new Date().toISOString() }));
  denied(await add({ start_at: '2020-01-01', end_at: '2020-01-02' }));
  denied(await add({ photo_path: `${friend.id}/a.jpg` }));
  denied(await add({ status: 'agreed' }));
  denied(await add({ owner: friend.id }));
});

test('харуулах зар: санал, сонголт, дахин нээх', async () => {
  const sit = ok(await owner.db.from('sits').insert(sitting()).select().single());
  const seen = async (who) => ok(await who.db.from('sits').select().eq('id', sit.id)).length;
  assert.equal(await seen(stranger), 1);
  denied(await friend.db.from('sits').update({ note: 'x' }).eq('id', sit.id));
  denied(await owner.db.rpc('start_sit_chat', { sit: sit.id }));
  const chat = ok(await friend.db.rpc('start_sit_chat', { sit: sit.id }));
  assert.equal(ok(await friend.db.rpc('start_sit_chat', { sit: sit.id })), chat);
  denied(await owner.db.rpc('pick_sitter', { chat })); // хараахан юу ч бичээгүй
  ok(await friend.db.from('messages').insert({ conversation_id: chat, body: 'Би харж чадна' }));
  denied(await friend.db.rpc('pick_sitter', { chat }));
  denied(await stranger.db.rpc('pick_sitter', { chat }));
  denied(await stranger.db.from('messages').insert({ conversation_id: chat, body: 'x' }));
  const [row] = ok(await owner.db.rpc('my_chats', { chat }));
  assert.deepEqual([row.sit_id, row.report_id, row.report_kind, row.report_name, row.chosen], [sit.id, null, 'sit', 'Хасар', false]);
  ok(await owner.db.rpc('pick_sitter', { chat }));
  assert.deepEqual([await seen(owner), await seen(friend), await seen(stranger)], [1, 1, 0]);
  assert.equal(ok(await friend.db.rpc('my_chats', { chat }))[0].chosen, true);
  denied(await stranger.db.rpc('start_sit_chat', { sit: sit.id }));
  denied(await friend.db.rpc('set_sit_open', { sit: sit.id, value: true }));
  ok(await owner.db.rpc('set_sit_open', { sit: sit.id, value: true }));
  assert.equal(await seen(stranger), 1);
  ok(await owner.db.rpc('set_sit_open', { sit: sit.id, value: false }));
  assert.equal(await seen(stranger), 0);
});

test('хүн мэдээлэхэд хоёр тал бие биенээ харахгүй, мэдээллийг хэн ч уншихгүй', async () => {
  const bad = await person('Муу');
  const sit = ok(await bad.db.from('sits').insert(sitting()).select().single());
  denied(await stranger.db.rpc('report_person', { why: 'junk', sit: sit.id }));
  denied(await bad.db.rpc('report_person', { why: 'scam', sit: sit.id }));
  ok(await stranger.db.rpc('report_person', { why: 'scam', sit: sit.id }));
  assert.equal(ok(await stranger.db.from('sits').select().eq('id', sit.id)).length, 0);
  denied(await stranger.db.rpc('start_sit_chat', { sit: sit.id }));
  for (const who of [stranger, bad]) denied(await who.db.from('complaints').select());
  const chat = ok(await friend.db.rpc('start_sit_chat', { sit: sit.id }));
  denied(await stranger.db.rpc('report_person', { why: 'rude', chat }));
  ok(await bad.db.rpc('report_person', { why: 'rude', chat }));
  denied(await friend.db.from('messages').insert({ conversation_id: chat, body: 'x' }));
});

test('PET AI-ийн өдрийн тоог хэн ч өөрөө уншиж, өөрчилж чадахгүй', async () => {
  denied(await owner.db.rpc('ai_take', { person: owner.id, person_limit: 999, total_limit: 999 }));
  denied(await owner.db.rpc('ai_refund', { person: owner.id }));
  denied(await owner.db.from('ai_usage').select());
});

test('зураг: зөвхөн өөрийн хавтас, зөвхөн JPEG', async () => {
  const box = (p) => p.db.storage.from('pet-photos');
  const path = `${owner.id}/${randomUUID()}.jpg`;
  ok(await box(owner).upload(path, JPEG, { contentType: 'image/jpeg' }));
  const res = await fetch(box(owner).getPublicUrl(path).data.publicUrl);
  assert.equal(res.status, 200);
  denied(await box(friend).upload(`${owner.id}/${randomUUID()}.jpg`, JPEG, { contentType: 'image/jpeg' }));
  denied(await box(friend).upload(path, JPEG, { contentType: 'image/jpeg', upsert: true }));
  denied(await box(owner).upload(`${owner.id}/a.html`, Buffer.from('<b>'), { contentType: 'text/html' }));
  assert.equal(ok(await box(friend).list(owner.id)).length, 0);
  await box(friend).remove([path]);
  assert.equal(ok(await box(owner).list(owner.id)).length, 1);
});

test('өдөрт 10-аас олон зар оруулахгүй', async () => {
  const spammer = await person('Спам');
  for (let i = 0; i < 10; i++) await post(spammer);
  const { error } = await spammer.db.from('reports').insert(report(spammer));
  assert.equal(error.message, 'too_many');
});

test('бүртгэлээ устгахад бүх зүйл нь устана', async () => {
  const gone = await person('Явсан');
  const r = await post(gone);
  ok(await gone.db.rpc('delete_account'));
  assert.equal(ok(await friend.db.from('reports').select().eq('id', r.id)).length, 0);
});
