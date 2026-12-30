import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { BASE, RIDGES, toPath, type Pt } from '../lib/print';
import { buzz } from './ui';

export type Phase = 'typing' | 'ok' | 'bad';
const TINT = { typing: '#FFFFFF', ok: '#3DDC84', bad: '#FF4D57' } as const;
const GLOW = { idle: 'rgba(20,28,40,0.30)', typing: 'rgba(242,104,27,0.34)', ok: 'rgba(38,190,110,0.42)', bad: 'rgba(235,60,75,0.42)' } as const;
const FLY = 460;
const LAG = 55;
const SCAN = 650;
const MORPH = 620;

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => 1 - (1 - n) ** 3;
const both = (n: number) => (n < 0.5 ? 4 * n ** 3 : 1 - (-2 * n + 2) ** 3 / 2);
const mix = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/**
 * Код бичих тоолонд нүднээс нь зураас ниссээр сарвууны хээ бүрдэнэ. Зөв бол зөв тэмдэг, буруу бол X болно.
 * size: хар дөрвөлжин. width, below: зураас нисэх нийт талбай. origins: нүднүүдийн төв (width дотор).
 */
export function PawPrint({ size, width, below, origins, count, phase, calm, onDone }: {
  size: number; width: number; below: number; origins: number[]; count: number; phase: Phase; calm: boolean; onDone: (phase: 'ok' | 'bad') => void;
}) {
  const k = size / 300;
  const left = (width - size) / 2;
  const born = useRef<number[]>([]);
  const began = useRef(0);
  const done = useRef(onDone);
  done.current = onDone;
  const [now, setNow] = useState(0);

  useEffect(() => {
    const t = performance.now();
    born.current = Array.from({ length: count }, (_, i) => born.current[i] ?? (calm ? t - 5000 : t));
    if (phase !== 'typing') {
      began.current = t;
      buzz(phase === 'ok' ? 'success' : 'tap');
    }
    const span = calm ? 60 : phase === 'typing' ? FLY + LAG * 5 + 460 : phase === 'ok' ? SCAN + MORPH + 80 : SCAN + MORPH + 1250;
    const hold = calm && phase !== 'typing' ? 1100 : 0;
    let frame = 0;
    let end: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      const at = performance.now();
      setNow(at);
      if (at - t < span) frame = requestAnimationFrame(tick);
      else if (phase !== 'typing') end = setTimeout(() => done.current(phase), hold);
    };
    tick();
    return () => { cancelAnimationFrame(frame); clearTimeout(end); };
  }, [count, phase, calm]);

  const scene = useMemo(() => {
    const layer = { white: '', warm: '', hot: '', tint: '' };
    const t = phase === 'typing' ? 0 : now - began.current + (calm ? SCAN + MORPH : 0);
    const scan = clamp(t / SCAN) * 300;
    const morph = clamp((t - SCAN) / MORPH);
    const burst = phase === 'bad' && !calm ? clamp((t - SCAN - MORPH - 750) / 450) : 0;
    for (const r of RIDGES) {
      const start = born.current[r.part];
      if (start == null) continue;
      if (phase !== 'typing') {
        if (r.y > scan) { layer.white += toPath(r.pts); continue; }
        const target = phase === 'ok' ? r.check : r.cross;
        layer.tint += toPath(r.pts.map((p, i) => {
          const q = mix(p, target[i]!, both(clamp(morph * 1.35 - (r.delay / 240) * 0.35)));
          return burst ? [q[0] + r.out[0] * ease(burst), q[1] + r.out[1] * ease(burst)] as const : q;
        }));
        continue;
      }
      const age = now - start - r.delay;
      const settled = FLY + LAG * (r.pts.length - 1);
      if (age <= 0) continue;
      if (age >= settled) { layer[age < settled + 180 ? 'warm' : 'white'] += toPath(r.pts); continue; }
      // Эхний цэг түрүүлж, сүүл нь хоцорч нисдэг тул зураас сунаж харагдана.
      const from: Pt = [(origins[r.part]! - left) / k + (r.delay / 240 - 0.5) * 34, (size + below) / k];
      layer.hot += toPath(r.pts.map((p, i) => mix(from, p, ease(clamp((age - i * LAG) / FLY)))));
    }
    return { ...layer, scan, scanning: phase !== 'typing' && !calm && t < SCAN + 120, fade: 1 - burst };
  }, [now, phase, calm]);

  const glow = phase === 'typing' ? (count ? GLOW.typing : GLOW.idle) : GLOW[phase];
  const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: 2.7 } as const;
  return (
    <View style={{ width, height: size }} accessible accessibilityLabel="Сарвууны хээ">
      <View style={{ position: 'absolute', left, width: size, height: size, borderRadius: size * 0.21, backgroundColor: '#0C0D10', boxShadow: `0px 14px 44px ${glow}` }} />
      <Svg style={StyleSheet.absoluteFill} width={width} height={size + below} viewBox={`0 0 ${width} ${size + below}`} pointerEvents="none">
        <Defs>
          <RadialGradient id="tile" cx="50%" cy="50%" r="72%">
            <Stop offset="0" stopColor={phase === 'ok' ? '#0F3325' : phase === 'bad' ? '#3A1218' : count ? '#1E1712' : '#151A26'} />
            <Stop offset="1" stopColor="#090A0D" />
          </RadialGradient>
          <LinearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={TINT[phase]} stopOpacity={0} /><Stop offset="1" stopColor={TINT[phase]} stopOpacity={0.45} /></LinearGradient>
        </Defs>
        <G transform={`translate(${left} 0) scale(${k})`}>
          <Rect width={300} height={300} rx={63} fill="url(#tile)" />
          <Path d={BASE} {...line} strokeWidth={1.6} stroke={phase === 'typing' ? '#8FA0C0' : TINT[phase]} strokeOpacity={0.16} />
          {scene.scanning ? <><Rect x={22} width={256} y={Math.max(0, scene.scan - 46)} height={Math.min(46, scene.scan)} fill="url(#beam)" /><Rect x={14} width={272} y={Math.min(297, scene.scan)} height={2.4} rx={1.2} fill={TINT[phase]} /></> : null}
          {scene.white ? <Path d={scene.white} {...line} stroke="#FFFFFF" /> : null}
          {scene.warm ? <Path d={scene.warm} {...line} stroke="#FFC79E" /> : null}
          {scene.hot ? <Path d={scene.hot} {...line} stroke="#F2681B" /> : null}
          {scene.tint ? <Path d={scene.tint} {...line} strokeWidth={3} stroke={TINT[phase]} strokeOpacity={scene.fade} /> : null}
        </G>
      </Svg>
    </View>
  );
}
