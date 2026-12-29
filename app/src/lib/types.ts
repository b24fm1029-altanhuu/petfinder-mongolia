export type Species = 'dog' | 'cat';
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
  lastSeenAt: string;
  /** Зөвхөн дүүрэг сонгосон. Цэг нь дүүргийн төв тул яг газар биш. */
  approx: boolean;
};

export type Report = ReportInfo & {
  id: string;
  /** Зургийн хаяг. */
  photo: string;
  /** Амьтан эзэндээ очсон, зар хаагдсан. */
  closed: boolean;
  closedAt: string | null;
  distanceKm?: number;
  /** Миний оруулсан зар. */
  mine: boolean;
};

export type Sighting = { id: string; reportId: string; place: string; note: string; at: string; sentAt: string; mine: boolean };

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
