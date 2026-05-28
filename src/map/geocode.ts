export type GeocodeResult = { label: string; lat: number; lng: number };

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;
const BASE = 'https://api.mapbox.com/geocoding/v5/mapbox.places';

type MapboxFeature = { place_name: string; center: [number, number] };
type MapboxResponse = { features: MapboxFeature[] };

export async function searchAddress(q: string): Promise<GeocodeResult[]> {
  if (!q.trim()) return [];
  const url = `${BASE}/${encodeURIComponent(q.trim())}.json?access_token=${TOKEN}&limit=5&types=address,place,postcode`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const j = await res.json() as MapboxResponse;
  return j.features.map((f) => ({ label: f.place_name, lat: f.center[1], lng: f.center[0] }));
}

export async function reverseGeocode(lat: number, lng: number): Promise<string | undefined> {
  const url = `${BASE}/${lng},${lat}.json?access_token=${TOKEN}&limit=1&types=address`;
  const res = await fetch(url);
  if (!res.ok) return undefined;
  const j = await res.json() as MapboxResponse;
  return j.features[0]?.place_name;
}
