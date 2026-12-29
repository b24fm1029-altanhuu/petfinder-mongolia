export type Species = 'dog' | 'cat';
export type Status = 'lost' | 'found';
export type Coords = { latitude: number; longitude: number };

/** lost: эзэн нь хайж байна. found: олсон хүн эзнийг нь хайж байна. */
export type Kind = 'lost' | 'found';

export type ReportInfo = Coords & {
  kind: Kind;
  species: Species;
  name: string;
  breed: string;
  color: string;
  size: string;
  condition: string;
  description: string;
  place: string;
  phone: string;
  /** Жишээ зургийн нэр, утасны зураг (data:) эсвэл https холбоос. */
  photo: string;
  lastSeenAt: string;
  /** Зөвхөн дүүрэг сонгосон. Цэг нь дүүргийн төв тул яг газар биш. */
  approx?: boolean;
};

export type Report = ReportInfo & {
  id: string;
  /** found болвол амьтан эзэндээ очсон, зар хаагдсан гэсэн үг. */
  status: Status;
  foundAt?: string | null;
  distanceKm?: number;
  /** Энэ утаснаас оруулсан зар. */
  mine: boolean;
  /** Аппад суулгасан зохиомол зар. */
  sample: boolean;
};

export type NearbyQuery = Coords & { radiusKm: number; kind?: Kind; species?: Species };

export type Vaccine = { name: string; date: string; next: string; kind: 'vaccine' | 'pill' };
export type Pet = {
  id: string;
  species: Species;
  name: string;
  breed: string;
  sex: 'Эр' | 'Эм';
  born: string;
  weight: number;
  weights: { month: number; kg: number }[];
  color: string;
  allergy: string;
  mark: string;
  history: string;
  photo: string;
  vaccines: Vaccine[];
  visits: { name: string; date: string }[];
};
