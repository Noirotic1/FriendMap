// Stub: Drive-backed implementation will replace these in Task 24.
const cache = new Map<string, string>(); // photoFileId -> object URL

export function rememberLocalPhoto(file: File, photoFileId: string): string {
  const url = URL.createObjectURL(file);
  cache.set(photoFileId, url);
  return url;
}

export function urlFor(photoFileId?: string): string | undefined {
  return photoFileId ? cache.get(photoFileId) : undefined;
}
