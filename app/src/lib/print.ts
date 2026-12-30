// Сарвууны хээ: хурууны хээ шиг судалтай зураас. 300 x 300 талбайд, 6 хэсэг (код бүрийн орон тоогоор).

export type Pt = readonly [number, number];
export type Ridge = { pts: Pt[]; part: number; delay: number; y: number; check: Pt[]; cross: Pt[]; out: Pt };
export const POINTS = 6;

let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

type Pad = { cx: number; cy: number; turn: number; r: (t: number) => number; size: number };
const oval = (a: number, b: number) => (t: number) => (a * b) / Math.hypot(b * Math.cos(t), a * Math.sin(t));
const toe = (cx: number, cy: number, turn: number, a: number, b: number): Pad => ({ cx, cy, turn: (turn * Math.PI) / 180, r: oval(a, b), size: Math.min(a, b) });
const PADS: Pad[] = [
  toe(56, 126, -24, 25, 34), toe(114, 74, -8, 27, 39), toe(186, 74, 8, 27, 39), toe(244, 126, 24, 25, 34),
  { cx: 150, cy: 198, turn: 0, size: 58, r: (t) => oval(70, 58)(t) + 9 * Math.cos(3 * (t + Math.PI / 2)) },
];

/** Шугамыг жигд 6 цэгт хуваана. */
function sample(line: Pt[], from: number, to: number): Pt[] {
  const at = (d: number): Pt => {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1]!, line[i]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d <= len || i === line.length - 1) { const k = len ? Math.min(1, d / len) : 0; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
      d -= len;
    }
    return line[0]!;
  };
  return Array.from({ length: POINTS }, (_, i) => at(from + ((to - from) * i) / (POINTS - 1)));
}
const lengthOf = (line: Pt[]) => line.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - line[i]![0], p[1] - line[i]![1]), 0);

/** Зөв тэмдэг, X: зэрэгцээ шугамуудыг n ширхэг хэсэгт хуваана. */
function slots(lines: Pt[][], n: number): Pt[][] {
  const total = lines.reduce((sum, l) => sum + lengthOf(l), 0);
  const out: Pt[][] = [];
  lines.forEach((l, i) => {
    const len = lengthOf(l);
    const count = i === lines.length - 1 ? n - out.length : Math.round((n * len) / total);
    for (let k = 0; k < count; k++) out.push(sample(l, (len * k) / count, (len * (k + 1)) / count));
  });
  return out.sort((a, b) => a[2]![0] - b[2]![0]);
}

const CHECK: Pt[][] = Array.from({ length: 7 }, (_, i) => [[90 + 4.5 * i, 162 - 4.5 * i], [138, 210 - 9 * i], [220 - 4.5 * i, 128 - 4.5 * i]]);
const CROSS: Pt[][] = [-2, -1, 0, 1, 2].flatMap((k) => { const o = k * 6; return [[[102 + o, 102 - o], [198 + o, 198 - o]], [[198 + o, 102 + o], [102 + o, 198 + o]]] as Pt[][]; });

function build(): Ridge[] {
  const raw: { pts: Pt[]; part: number }[] = [];
  PADS.forEach((pad, p) => {
    const rings = Math.floor(pad.size / 6.6);
    for (let ring = 0; ring < rings; ring++) {
      const k = (ring + 0.55) / (rings - 0.45);
      const phase = rnd() * 6.28;
      const lift = (1 - k) * pad.size * 0.16; // төв нь арай дээр, жинхэнэ хээ шиг
      const line: Pt[] = Array.from({ length: 73 }, (_, i) => {
        const t = phase + (i / 72) * Math.PI * 2;
        const r = pad.r(t) * k + Math.sin(t * 5 + ring * 1.7) * 0.9;
        const [x, y] = [r * Math.cos(t), r * Math.sin(t) - lift];
        return [pad.cx + x * Math.cos(pad.turn) - y * Math.sin(pad.turn), pad.cy + x * Math.sin(pad.turn) + y * Math.cos(pad.turn)];
      });
      const len = lengthOf(line);
      for (let d = 0; d < len - 6;) {
        const end = Math.min(len - 3, d + 16 + rnd() * 30);
        if (end - d > 5) raw.push({ pts: sample(line, d, end), part: p < 4 ? p : ring < rings * 0.62 ? 4 : 5 });
        d = end + 4.5;
      }
    }
  });
  raw.sort((a, b) => a.pts[2]![0] - b.pts[2]![0]);
  const [check, cross] = [slots(CHECK, raw.length), slots(CROSS, raw.length)];
  return raw.map((r, i) => {
    const [x, y] = r.pts[2]!;
    const a = rnd() * 6.28;
    return { ...r, y, delay: rnd() * 240, check: check[i]!, cross: cross[i]!, out: [(x - 150) * 0.35 + Math.cos(a) * 26, (y - 150) * 0.35 + Math.sin(a) * 26] };
  });
}
export const RIDGES = build();

export const toPath = (pts: readonly Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
export const BASE = RIDGES.map((r) => toPath(r.pts)).join('');
