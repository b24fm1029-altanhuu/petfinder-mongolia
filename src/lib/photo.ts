import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/** Зураг сонгож, жижигрүүлээд буцаана. Болиулсан бол null. */
export async function pickPhoto(from: 'camera' | 'library'): Promise<string | null> {
  if (from === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) throw new Error('Камер ашиглах зөвшөөрөл өгөөгүй байна. Утасны тохиргооноос нээнэ үү.');
  }
  const result = from === 'camera'
    ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'] })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
  if (result.canceled) return null;

  // Утасны зураг хэдэн MB байдаг. 900px болгож жижигрүүлээд, апп хаагдсан ч
  // алга болохгүйн тулд зарын хамт бичвэр (data URI) хэлбэрээр хадгална.
  const { uri, width } = result.assets[0];
  const context = ImageManipulator.manipulate(uri);
  if (width > 900) context.resize({ width: 900 });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: 0.6, format: SaveFormat.JPEG, base64: true });
  if (!saved.base64) throw new Error('Зургийг уншиж чадсангүй. Өөр зураг сонгоно уу.');
  return `data:image/jpeg;base64,${saved.base64.replace(/^data:[^,]*,/, '')}`;
}
