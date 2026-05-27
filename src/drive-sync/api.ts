import { token } from './gis';
import type { FriendMapFile } from '../lib/types';

const FILE_NAME = 'friendmap.json';

export function findFileQuery(name: string): string {
  return `name='${name}' and 'appDataFolder' in parents and trashed=false`;
}

export function parseFindResponse(j: { files: Array<{ id: string }> }): string | undefined {
  return j.files[0]?.id;
}

export function multipartBody(
  metadata: Record<string, unknown>,
  content: string,
  contentType = 'application/json',
): { body: string; contentType: string } {
  const boundary = `boundary-${Math.random().toString(36).slice(2)}`;
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${contentType}\r\n\r\n` +
    `${content}\r\n` +
    `--${boundary}--`;
  return { body, contentType: `multipart/related; boundary=${boundary}` };
}

async function authHeaders(): Promise<Record<string, string>> {
  const t = token();
  if (!t) throw new Error('not authenticated');
  return { Authorization: `Bearer ${t}` };
}

export async function findAppFile(): Promise<string | undefined> {
  const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${encodeURIComponent(findFileQuery(FILE_NAME))}&fields=files(id,name,modifiedTime)`;
  const res = await fetch(url, { headers: await authHeaders() });
  if (!res.ok) throw new Error(`drive find failed: ${res.status}`);
  return parseFindResponse(await res.json());
}

export async function downloadAppFile(fileId: string): Promise<FriendMapFile> {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  const res = await fetch(url, { headers: await authHeaders() });
  if (!res.ok) throw new Error(`drive download failed: ${res.status}`);
  return res.json() as Promise<FriendMapFile>;
}

export async function uploadAppFile(file: FriendMapFile, existingId?: string): Promise<string> {
  const content = JSON.stringify(file);
  if (!existingId) {
    const { body, contentType } = multipartBody({ name: FILE_NAME, parents: ['appDataFolder'] }, content);
    const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
      method: 'POST',
      headers: { ...(await authHeaders()), 'Content-Type': contentType },
      body,
    });
    if (!res.ok) throw new Error(`drive upload failed: ${res.status}`);
    return (await res.json() as { id: string }).id;
  }
  const res = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=media`, {
    method: 'PATCH',
    headers: { ...(await authHeaders()), 'Content-Type': 'application/json' },
    body: content,
  });
  if (!res.ok) throw new Error(`drive patch failed: ${res.status}`);
  return existingId;
}

export async function fetchModifiedTime(fileId: string): Promise<string | undefined> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=modifiedTime`, { headers: await authHeaders() });
  if (!res.ok) return undefined;
  return (await res.json() as { modifiedTime?: string }).modifiedTime;
}
