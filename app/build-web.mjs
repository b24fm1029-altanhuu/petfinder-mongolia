// Вэб хувилбарыг ../docs хавтсанд гаргана. GitHub Pages тэндээс үзүүлнэ. Ажиллуулах: npm run build:web
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = process.env.WEB_BASE ?? '/petfinder-mongolia';
const docs = new URL('../docs/', import.meta.url);
// expo export хавтсаа бүхэлд нь цэвэрлэдэг. README-ийн зургуудыг устгуулахгүйн тулд түр хавтсанд гаргаад хуулна.
const out = mkdtempSync(join(tmpdir(), 'petfinder-web-'));
execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', out], { stdio: 'inherit', env: { ...process.env, WEB_BASE: base }, cwd: new URL('.', import.meta.url) });
for (const old of ['_expo', 'assets', 'index.html', '404.html', 'metadata.json', 'favicon.ico', 'touch-icon.png', 'og.png']) rmSync(new URL(old, docs), { recursive: true, force: true });
cpSync(out, docs, { recursive: true });
rmSync(out, { recursive: true, force: true });

const page = new URL('index.html', docs);
writeFileSync(page, readFileSync(page, 'utf8').replaceAll('%WEB_BASE%', base));
copyFileSync(page, new URL('404.html', docs)); // дотоод хуудасны холбоос, refresh ажиллана
writeFileSync(new URL('.nojekyll', docs), ''); // эс тэгвээс _expo хавтас үзэгдэхгүй
