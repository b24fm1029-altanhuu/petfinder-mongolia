import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/** Дэлгэцийн хэсгийг зураг болгоод хуваалцах цонх нээнэ. Вэб: shareImage.web.ts */
export async function shareImage(view: RefObject<ComponentRef<typeof View> | null>, dialogTitle: string): Promise<'shared' | 'saved'> {
  const uri = await captureRef(view, { format: 'jpg', quality: 0.92, result: 'tmpfile' });
  if (!(await Sharing.isAvailableAsync())) throw new Error('unavailable');
  await Sharing.shareAsync(uri.startsWith('file:') ? uri : `file://${uri}`, // iPhone зам дангаар нь буцаадаг
    { mimeType: 'image/jpeg', UTI: 'public.jpeg', dialogTitle });
  return 'shared';
}
