import type { ImageSourcePropType } from 'react-native';

// Танилцуулгын зураг: Oxford-IIIT Pet Dataset, CC BY-SA 4.0, засварласан.
const PHOTOS: Record<string, ImageSourcePropType> = {
  gin: require('../../assets/samples/gin.jpg'),
  leo: require('../../assets/samples/leo.jpg'),
  hero: require('../../assets/samples/steppe.jpg'),
};

export const photoSource = (photo: string): ImageSourcePropType => PHOTOS[photo] ?? { uri: photo };
