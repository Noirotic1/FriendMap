import { token } from '../drive-sync/gis';
import { uploadPhoto, fetchPhotoUrl } from '../drive-sync/photos';

const cache = new Map<string, string>();
const pending = new Set<string>();

export async function attachPhoto(file: File): Promise<string> {
  if (token()) {
    const id = await uploadPhoto(file);
    cache.set(id, URL.createObjectURL(file));
    return id;
  }
  const localId = `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  cache.set(localId, URL.createObjectURL(file));
  pending.add(localId);
  return localId;
}

export function urlFor(photoFileId?: string): string | undefined {
  return photoFileId ? cache.get(photoFileId) : undefined;
}

export async function hydratePhotoUrl(photoFileId: string): Promise<void> {
  if (cache.has(photoFileId) || photoFileId.startsWith('local-')) return;
  try {
    const url = await fetchPhotoUrl(photoFileId);
    cache.set(photoFileId, url);
  } catch { /* ignore */ }
}
