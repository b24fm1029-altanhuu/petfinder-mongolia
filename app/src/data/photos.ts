import type { ImageSourcePropType } from 'react-native';

// Жишээ зураг: Oxford-IIIT Pet Dataset, CC BY-SA 4.0, засварласан.
const PHOTOS: Record<string, ImageSourcePropType> = {
  shi: require('../../assets/samples/shi.jpg'),
  snow: require('../../assets/samples/snow.jpg'),
  sam: require('../../assets/samples/sam.jpg'),
  rb: require('../../assets/samples/rb.jpg'),
  bea: require('../../assets/samples/bea.jpg'),
  bri: require('../../assets/samples/bri.jpg'),
  gin: require('../../assets/samples/gin.jpg'),
  leo: require('../../assets/samples/leo.jpg'),
  mei: require('../../assets/samples/mei.jpg'),
  pup: require('../../assets/samples/pup.jpg'),
  rag: require('../../assets/samples/rag.jpg'),
  ber: require('../../assets/samples/ber.jpg'),
  pug: require('../../assets/samples/pug.jpg'),
  hero: require('../../assets/samples/steppe.jpg'),
};

export const photoSource = (photo: string): ImageSourcePropType => PHOTOS[photo] ?? { uri: photo };

/** Жижиг картад нүүрийг нь ойртуулж харуулах: [томруулалт, зүүнээс, дээрээс] (картын өргөнөөр). */
export const CLOSE_UP: Record<string, [number, number, number]> = {
  shi: [1.25, 0.12, 0.05], bri: [1.55, 0.25, 0.12], gin: [1.5, 0.2, 0.12], pup: [1.6, 0.3, 0.02], rag: [1.8, 0.4, 0.15], ber: [1.8, 0.35, 0.12], pug: [1.7, 0.3, 0.05],
};
