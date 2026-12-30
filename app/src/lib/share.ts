import { Platform, Share } from 'react-native';
import { toast } from '../components/ui';

const SITE = 'https://b24fm1029-altanhuu.github.io/petfinder-mongolia/';
/** Энэ холбоосыг нээхэд апп суулгаагүй, бүртгэлгүй хүн ч яг тэр зарыг харна. */
export const reportLink = (id: string) => `${SITE}?pet=${id}`;

/** Бичвэр хуваалцах цонх. Хөтөч дэмждэггүй бол хуулна. */
export async function shareText(message: string) {
  if (Platform.OS === 'web' && !navigator.share) {
    try { await navigator.clipboard.writeText(message); toast('Хууллаа. Хүссэн газраа буулгаарай.'); } catch { toast('Энэ төхөөрөмж дээр хуваалцах боломжгүй байна.', true); }
    return;
  }
  try { await Share.share({ message }); } catch (e) { if ((e as Error).name !== 'AbortError') toast('Энэ төхөөрөмж дээр хуваалцах боломжгүй байна.', true); }
}
