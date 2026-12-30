import { distanceKm } from './geo';
import { myId } from './session';
import { run, supabase } from './supabase';
import type { Coords, Kind, Report, ReportInfo, Sighting, Species } from './types';

// Алга болсон, олдсон зар, «харсан» мэдээ. Хэн юуг харж болохыг сервер шийднэ (supabase/migrations).

const BUCKET = 'pet-photos';
const box = () => supabase.storage.from(BUCKET);
export const photoUrl = (path: string) => box().getPublicUrl(path).data.publicUrl;

type Row = {
  id: string; owner: string; kind: Kind; species: Species; name: string; breed: string; color: string; size: string; condition: string;
  description: string; place: string; photo_path: string; latitude: number; longitude: number; approx: boolean;
  last_seen_at: string; status: 'open' | 'closed'; closed_at: string | null;
};

const fromRow = ({ owner, photo_path, last_seen_at, status, closed_at, ...r }: Row): Report => ({
  ...r, photo: photoUrl(photo_path), lastSeenAt: last_seen_at, closed: status === 'closed', closedAt: closed_at, mine: owner === myId(),
});

type GuestRow = Omit<Row, 'owner' | 'approx' | 'status' | 'closed_at'>;
/** Бүртгэлгүй хүнд: эзэнгүй, 1 км орчим бүдгэрсэн байршилтай. */
async function guestReports(b: { south: number; west: number; north: number; east: number } | null, one: string | null = null): Promise<Report[]> {
  const rows: GuestRow[] = await run(supabase.rpc('guest_reports', { ...(b ?? { south: null, west: null, north: null, east: null }), one }));
  return rows.map(({ photo_path, last_seen_at, ...r }) => ({ ...r, photo: photoUrl(photo_path), lastSeenAt: last_seen_at, approx: true, closed: false, closedAt: null, mine: false }));
}

/** Дөрвөлжин талбай доторх нээлттэй зарууд, шинэ нь эхэндээ. */
export async function listArea(b: { south: number; west: number; north: number; east: number }): Promise<Report[]> {
  if (!myId()) return guestReports({ south: b.south, west: b.west, north: b.north, east: b.east });
  const rows: Row[] = await run(
    supabase.from('reports').select('*').eq('status', 'open')
      .gte('latitude', b.south).lte('latitude', b.north).gte('longitude', b.west).lte('longitude', b.east)
      .order('created_at', { ascending: false }).limit(300),
  );
  return rows.map(fromRow);
}

/** Дөрвөлжин талбайгаар серверээс авч, яг зайгаар нь утсан дээр шүүнэ. */
export async function listNearby({ latitude, longitude, radiusKm }: Coords & { radiusKm: number }): Promise<Report[]> {
  const dLat = radiusKm / 110.5;
  const dLng = radiusKm / (111.3 * Math.max(0.1, Math.cos((latitude * Math.PI) / 180)));
  const rows = await listArea({ south: latitude - dLat, north: latitude + dLat, west: longitude - dLng, east: longitude + dLng });
  return rows.map((r) => ({ ...r, distanceKm: distanceKm({ latitude, longitude }, r) }))
    .filter((r) => r.distanceKm <= radiusKm);
}

export async function listMine(): Promise<Report[]> {
  if (!myId()) return [];
  const rows: Row[] = await run(supabase.from('reports').select('*').eq('owner', myId()).order('created_at', { ascending: false }));
  return rows.map(fromRow);
}

export async function getReport(id: string): Promise<Report | null> {
  if (!myId()) return (await guestReports(null, id))[0] ?? null;
  const row: Row | null = await run(supabase.from('reports').select('*').eq('id', id).maybeSingle());
  return row && fromRow(row);
}

export async function uploadPetPhoto(dataUri: string) {
  const bytes = Uint8Array.from(atob(dataUri.slice(dataUri.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  const path = `${myId()}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}.jpg`;
  // React Native нь Blob биш, ArrayBuffer илгээхэд найдвартай ажилладаг.
  await run(box().upload(path, bytes.buffer, { contentType: 'image/jpeg', cacheControl: '31536000' }));
  return path;
}

/** photo: утаснаас сонгосон зураг (data:image/jpeg). */
export async function createReport(input: ReportInfo, photo: string): Promise<Report> {
  const photo_path = await uploadPetPhoto(photo);
  const { lastSeenAt, ...rest } = input;
  try {
    const row: Row = await run(supabase.from('reports').insert({ ...rest, last_seen_at: lastSeenAt, photo_path }).select().single());
    return fromRow(row);
  } catch (e) {
    box().remove([photo_path]).then(() => {}, () => {});
    throw e;
  }
}

/** Амьтан эзэндээ очсон: зар жагсаалтаас алга болно. share: «Гэртээ харьсан» дотор нэр, зургийг нь харуулна. */
export async function closeReport(id: string, share: boolean) {
  await run(supabase.rpc('close_report', { report: id, share }));
}

export type Reunited = { id: string; kind: Kind; species: Species; name: string; breed: string; photo: string; since: string; closedAt: string };
type ReunitedRow = { id: string; kind: Kind; species: Species; name: string; breed: string; photo_path: string; missing_since: string; closed_at: string };
export async function listReunited(): Promise<Reunited[]> {
  if (!myId()) return [];
  const rows: ReunitedRow[] = await run(supabase.rpc('reunited_pets'));
  return rows.map(({ photo_path, missing_since, closed_at, ...r }) => ({ ...r, photo: photoUrl(photo_path), since: missing_since, closedAt: closed_at }));
}

export async function deleteReport(report: Report) {
  await run(supabase.from('reports').delete().eq('id', report.id));
  const path = report.photo.split(`/${BUCKET}/`)[1];
  if (path) box().remove([path]).then(() => {}, () => {});
}

type SightingRow = { id: string; report_id: string; reporter: string; place: string; note: string; seen_at: string; created_at: string };
const toSighting = (s: SightingRow): Sighting => ({ id: s.id, reportId: s.report_id, place: s.place, note: s.note, at: s.seen_at, sentAt: s.created_at, mine: s.reporter === myId() });

export async function listSightings(reportId: string): Promise<Sighting[]> {
  if (!myId()) return [];
  const rows: SightingRow[] = await run(supabase.from('sightings').select('*').eq('report_id', reportId).order('seen_at', { ascending: false }));
  return rows.map(toSighting);
}
/** Миний заруудад бусдын илгээсэн сүүлийн мэдээ. */
export async function listIncomingSightings(): Promise<Sighting[]> {
  const rows: SightingRow[] = await run(supabase.from('sightings').select('*').neq('reporter', myId()).order('created_at', { ascending: false }).limit(30));
  return rows.map(toSighting);
}
export async function addSighting(reportId: string, place: string, note: string, at: string) {
  await run(supabase.from('sightings').insert({ report_id: reportId, place, note, seen_at: at }));
}
