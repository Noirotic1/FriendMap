import { token } from './gis';

const photoUrlCache = new Map<string, string>();

export async function uploadPhoto(file: File): Promise<string> {
  const t = token();
  if (!t) throw new Error('not authenticated');
  const metadata = { name: `photo-${Date.now()}-${file.name}`, parents: ['appDataFolder'] };
  const init = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', {
    method: 'POST',
    headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': file.type },
    body: JSON.stringify(metadata),
  });
  if (!init.ok) throw new Error(`init upload failed: ${init.status}`);
  const uploadUrl = init.headers.get('Location');
  if (!uploadUrl) throw new Error('no upload location');
  const put = await fetch(uploadUrl, { method: 'PUT', body: file });
  if (!put.ok) throw new Error(`upload failed: ${put.status}`);
  const { id } = await put.json() as { id: string };
  return id;
}

export async function fetchPhotoUrl(fileId: string): Promise<string> {
  const cached = photoUrlCache.get(fileId);
  if (cached) return cached;
  const t = token();
  if (!t) throw new Error('not authenticated');
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${t}` },
  });
  if (!res.ok) throw new Error(`photo fetch failed: ${res.status}`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  photoUrlCache.set(fileId, url);
  return url;
}

export async function deleteFile(fileId: string): Promise<void> {
  const t = token();
  if (!t) return;
  await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${t}` },
  });
}

export async function listAppFiles(): Promise<Array<{ id: string; name: string }>> {
  const t = token();
  if (!t) return [];
  const res = await fetch('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=files(id,name)', {
    headers: { Authorization: `Bearer ${t}` },
  });
  if (!res.ok) return [];
  return (await res.json() as { files: Array<{ id: string; name: string }> }).files;
}
