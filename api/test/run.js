// Points Prisma at the test database, applies the migrations, then runs the tests.
require('dotenv').config({ quiet: true });
const { execSync } = require('node:child_process');

const testUrl = process.env.TEST_DATABASE_URL;

function databaseOf(url) {
  const { hostname, port, pathname } = new URL(url);
  return `${hostname}:${port || 5432}${pathname}`;
}

if (!testUrl) {
  console.error('Set TEST_DATABASE_URL in .env first (see .env.example).');
  process.exit(1);
}
if (process.env.DATABASE_URL && databaseOf(testUrl) === databaseOf(process.env.DATABASE_URL)) {
  console.error('TEST_DATABASE_URL must be a different database from DATABASE_URL: the tests delete every report.');
  process.exit(1);
}

const options = { stdio: 'inherit', env: { ...process.env, DATABASE_URL: testUrl } };
try {
  execSync('npx prisma migrate deploy', options);
  execSync('node --test test/reports.test.js', options);
} catch {
  process.exit(1);
}
