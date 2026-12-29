import { Platform } from 'react-native';

// Figma дизайны өнгө, фонт, сүүдэр. Нэг газар өөрчилбөл бүх дэлгэцэд солигдоно.
export const color = {
  brand: '#153D32',
  green: '#4F7A69',
  greenSoft: '#C9D8CF',
  page: '#F7F8F5',
  card: '#FFFFFF',
  mint: '#EEF2ED',
  line: '#E5E9E5',
  orange: '#D7A45B',
  orangeSoft: '#FAF1E2',
  orangeText: '#7A5216',
  text: '#202824',
  muted: '#46524C',
  inverse: '#FFFFFF',
  onBrand: '#C5D3CB',
  red: '#A93226',
  redSoft: '#FBEDEB',
};

export const font = {
  regular: 'Inter_400Regular',
  semi: 'Inter_600SemiBold',
  medium: 'Manrope_500Medium',
  heading: 'Manrope_700Bold',
};

export const NAV_HEIGHT = 76;

export const shadow = Platform.select({
  web: { boxShadow: '0 8px 24px rgba(20,61,51,0.10)' },
  default: { shadowColor: '#143D33', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
});
