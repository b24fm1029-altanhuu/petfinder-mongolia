const { test, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');

// "npm test" sets DATABASE_URL to the test database. Refuse to run any other way.
if (!process.env.TEST_DATABASE_URL || process.env.DATABASE_URL !== process.env.TEST_DATABASE_URL) {
  throw new Error('Run the tests with "npm test".');
}

const app = require('../src/app');
const prisma = require('../src/prisma');

let server;
let baseUrl;

// Sukhbaatar Square, Ulaanbaatar.
const square = { latitude: 47.9189, longitude: 106.9176 };
const sample = {
  species: 'dog',
  description: 'Brown dog with a red collar',
  photoUrl: 'https://example.com/dog.jpg',
  ...square,
  lastSeenAt: '2026-01-15T18:30:00+08:00',
};

before(async () => {
  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
beforeEach(() => prisma.lostPetReport.deleteMany());
after(async () => {
  await prisma.$disconnect();
  server.closeAllConnections();
  server.close();
});

async function call(method, path, body) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
const create = async (changes) => (await call('POST', '/reports', { ...sample, ...changes })).body;
const near = (extra = '') => call('GET', `/reports?lat=${square.latitude}&lng=${square.longitude}${extra}`);

test('creates a report and reads it back', async () => {
  const created = await call('POST', '/reports', sample);
  assert.equal(created.status, 201);
  assert.equal(created.body.status, 'lost');
  assert.equal(created.body.foundAt, null);
  assert.equal(created.body.lastSeenAt, '2026-01-15T10:30:00.000Z');

  const read = await call('GET', `/reports/${created.body.id}`);
  assert.equal(read.status, 200);
  assert.deepEqual(read.body, created.body);
});

test('ignores fields the caller may not set', async () => {
  const report = await create({ status: 'found', id: 999999 });
  assert.equal(report.status, 'lost');
  assert.notEqual(report.id, 999999);
});

test('refuses bad reports', async () => {
  const bad = [
    { species: 'bird' },
    { description: '   ' },
    { description: 'zero\0byte' },
    { photoUrl: 'javascript:alert(1)' },
    { photoUrl: 'not a link' },
    { latitude: 91 },
    { latitude: '47.9' },
    { longitude: null },
    { lastSeenAt: 'yesterday' },
    { lastSeenAt: '2026-02-30' },
    { lastSeenAt: '2026-02-30T10:00:00Z' },
    { lastSeenAt: '2999-01-01' },
  ];
  for (const changes of bad) {
    const res = await call('POST', '/reports', { ...sample, ...changes });
    assert.equal(res.status, 400, JSON.stringify(changes));
    assert.equal(res.body.errors.length, 1, JSON.stringify(res.body));
  }
  assert.equal((await call('POST', '/reports', '{broken')).status, 400);
  assert.equal((await call('POST', '/reports')).status, 400);
  assert.equal(await prisma.lostPetReport.count(), 0);
});

test('lists nearby reports, nearest first', async () => {
  const far = await create({ latitude: 49.4867, longitude: 105.9228 }); // Darkhan, about 190 km
  const close = await create({ latitude: 47.9279, longitude: 106.9176 }); // 0.009 degrees north, 1 km
  const here = await create();

  const res = await near();
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.map((r) => r.id), [here.id, close.id]);
  assert.equal(res.body[0].distanceKm, 0);
  assert.equal(res.body[1].distanceKm, 1);

  const wide = await near('&radiusKm=300');
  assert.deepEqual(wide.body.map((r) => r.id), [here.id, close.id, far.id]);
  assert.ok(wide.body[2].distanceKm > 180 && wide.body[2].distanceKm < 200);
});

test('filters nearby reports by species', async () => {
  await create();
  const cat = await create({ species: 'cat' });
  const res = await near('&species=cat');
  assert.deepEqual(res.body.map((r) => r.id), [cat.id]);
});

test('refuses bad searches', async () => {
  const paths = ['/reports', '/reports?lat=47.9', '/reports?lat=&lng=', '/reports?lat=x&lng=106', '/reports?lat=1&lat=2&lng=3'];
  for (const path of paths) assert.equal((await call('GET', path)).status, 400, path);
  for (const extra of ['&radiusKm=0', '&radiusKm=501', '&species=bird', '&status=x']) {
    assert.equal((await near(extra)).status, 400, extra);
  }
});

test('marks a pet as found and takes it off the lost list', async () => {
  const { id } = await create();
  const found = await call('PATCH', `/reports/${id}/found`);
  assert.equal(found.status, 200);
  assert.equal(found.body.status, 'found');
  assert.ok(found.body.foundAt);

  assert.deepEqual((await near()).body, []);
  assert.deepEqual((await near('&status=found')).body.map((r) => r.id), [id]);

  // Doing it again changes nothing.
  assert.deepEqual((await call('PATCH', `/reports/${id}/found`)).body, found.body);
});

test('answers 400 for a bad id and 404 for a missing report', async () => {
  for (const id of ['abc', '0', '1.5', '99999999999']) {
    assert.equal((await call('GET', `/reports/${id}`)).status, 400, id);
    assert.equal((await call('PATCH', `/reports/${id}/found`)).status, 400, id);
  }
  assert.equal((await call('GET', '/reports/2147483647')).status, 404);
  assert.equal((await call('PATCH', '/reports/2147483647/found')).status, 404);
  assert.equal((await call('GET', '/nothing')).status, 404);
});
