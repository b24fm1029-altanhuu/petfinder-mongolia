import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/** Утасны хөтчид зургийг хуваалцах цонхоор илгээнэ. Боломжгүй бол татаж хадгална. */
export async function shareImage(view: RefObject<ComponentRef<typeof View> | null>, title: string): Promise<'shared' | 'saved'> {
  const uri = await captureRef(view, { format: 'jpg', quality: 0.92, result: 'data-uri' });
  const bytes = Uint8Array.from(atob(uri.slice(uri.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  const file = new File([bytes], 'petfinder.jpg', { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'shared'; // хүн өөрөө болиулсан
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return 'saved';
}
