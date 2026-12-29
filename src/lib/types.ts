import type { ImageSourcePropType } from 'react-native';

export type Species = 'dog' | 'cat';
export type Status = 'lost' | 'found';
export type Coords = { latitude: number; longitude: number };

export type Report = Coords & {
  id: string;
  species: Species;
  name?: string;
  place?: string;
  description: string;
  photo: ImageSourcePropType;
  lastSeenAt: string;
  status: Status;
  foundAt?: string | null;
  distanceKm?: number;
  /** Энэ утаснаас оруулсан зар. Зөвхөн ийм зарыг «олдсон» болгож болно. */
  mine: boolean;
  /** Аппад суулгасан зохиомол зар. */
  sample: boolean;
};

export type NewReport = Coords & {
  species: Species;
  name: string;
  place: string;
  description: string;
  /** Жишээ горимд утасны зураг, API горимд https холбоос. */
  photoUri: string;
  lastSeenAt: string;
};

export type NearbyQuery = Coords & {
  radiusKm: number;
  status: Status;
  species?: Species;
};
