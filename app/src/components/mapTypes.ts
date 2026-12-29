import type { StyleProp, ViewStyle } from 'react-native';
import type { Coords, Kind } from '../lib/types';

export type Bounds = { south: number; west: number; north: number; east: number };
export type MapPin = Coords & { id: string; kind: Kind; photo: string; count: number; selected?: boolean; label: string };
export type PetMapProps = {
  center: Coords;
  /** Дэлгэцийн өндөрт багтах зай, км. */
  spanKm: number;
  pins?: MapPin[];
  onPin?: (id: string) => void;
  onEmpty?: () => void;
  /** Зураг хөдлөөд зогсоход голын цэг ба харагдаж буй хүрээ. */
  onMove?: (center: Coords, bounds: Bounds) => void;
  /** Ойролцоо байршлыг цэг биш, тойргоор харуулна. */
  circleKm?: number;
  /** Гадны товчоор хөдөлгөх: шинэ объект өгөхөд тийш очно. */
  goTo?: { at: Coords } | null;
  me?: Coords | null;
  still?: boolean;
  style?: StyleProp<ViewStyle>;
};
