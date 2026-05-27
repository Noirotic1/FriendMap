export type GeocodeResult = { label: string; lat: number; lng: number };

const BASE = 'https://nominatim.openstreetmap.org';
const HEADERS = { 'Accept-Language': 'en' };

export async function searchAddress(q: string): Promise<GeocodeResult[]> {
  if (!q.trim()) return [];
  const url = `${BASE}/search?format=jsonv2&limit=5&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) return [];
  const raw = await res.json() as Array<{ display_name: string; lat: string; lon: string }>;
  return raw.map((r) => ({ label: r.display_name, lat: parseFloat(r.lat), lng: parseFloat(r.lon) }));
}

export async function reverseGeocode(lat: number, lng: number): Promise<string | undefined> {
  const url = `${BASE}/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) return undefined;
  const j = await res.json() as { display_name?: string };
  return j.display_name;
}
