import { SvgXml } from 'react-native-svg';
import { color } from '../theme';

/** Figma-гийн Logo Mark. light: ногоон дэвсгэр дээрх цагаан хувилбар. */
export function Logo({ size, light }: { size: number; light?: boolean }) {
  const [pin, paw] = light ? [color.inverse, color.brand] : [color.accent, color.card];
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 107" fill="none">
<path fill="${pin}" d="M44 2.667C21.2 2.667 2.667 20.8 2.667 43.333C2.667 72 32 90.667 40 102C40.457 102.633 41.058 103.149 41.754 103.505C42.449 103.86 43.219 104.046 44 104.046C44.781 104.046 45.551 103.86 46.246 103.505C46.942 103.149 47.543 102.633 48 102C56 90.667 85.333 72 85.333 43.333C85.333 20.8 66.8 2.667 44 2.667Z"/>
<ellipse cx="29.333" cy="32" rx="5.6" ry="7.467" fill="${paw}"/><ellipse cx="44" cy="26" rx="5.867" ry="8" fill="${paw}"/><ellipse cx="58.667" cy="32" rx="5.6" ry="7.467" fill="${paw}"/>
<path fill="${paw}" d="M44 37.333C52 37.333 59.333 45.333 59.333 52C59.333 57.333 55.333 59.333 51.333 58.267C48.667 57.6 46.667 56.933 44 56.933C41.333 56.933 39.333 57.6 36.667 58.267C32.667 59.333 28.667 57.333 28.667 52C28.667 45.333 36 37.333 44 37.333Z"/>
<circle cx="73.333" cy="17.333" r="10.667" fill="${color.orange}"/></svg>`;
  return <SvgXml xml={xml} width={size} height={(size * 107) / 88} />;
}
