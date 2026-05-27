import { get, writable } from 'svelte/store';
import { fileStore } from '../pins/store';
import { findAppFile, downloadAppFile, uploadAppFile, fetchModifiedTime } from './api';
import { authState } from './gis';
import { listAppFiles, deleteFile } from './photos';

export type SyncState =
  | { kind: 'idle' }
  | { kind: 'syncing' }
  | { kind: 'conflict' }
  | { kind: 'error'; message: string };

type Event = { type: 'request' } | { type: 'success' } | { type: 'conflict' } | { type: 'error'; message: string };

export function syncReducer(_s: SyncState, e: Event): SyncState {
  switch (e.type) {
    case 'request': return { kind: 'syncing' };
    case 'success': return { kind: 'idle' };
    case 'conflict': return { kind: 'conflict' };
    case 'error': return { kind: 'error', message: e.message };
  }
}

export function conflictDecision(localUpdated: string, remoteModifiedTime?: string): 'write' | 'conflict' {
  if (!remoteModifiedTime) return 'write';
  return new Date(remoteModifiedTime) > new Date(localUpdated) ? 'conflict' : 'write';
}

export const syncState = writable<SyncState>({ kind: 'idle' });
let cachedFileId: string | undefined;
let lastSentUpdatedAt: string | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

export async function gcOrphanPhotos(): Promise<void> {
  const local = get(fileStore);
  const referenced = new Set(local.pins.map((p) => p.photoFileId).filter(Boolean) as string[]);
  const files = await listAppFiles();
  for (const f of files) {
    if (f.name === 'friendmap.json') continue;
    if (!referenced.has(f.id)) await deleteFile(f.id);
  }
}

export async function hydrateFromDrive(): Promise<void> {
  if (!get(authState).token) return;
  syncState.set({ kind: 'syncing' });
  try {
    cachedFileId = await findAppFile();
    if (cachedFileId) {
      const remote = await downloadAppFile(cachedFileId);
      const local = get(fileStore);
      if (local.pins.length === 0 || new Date(remote.updatedAt) > new Date(local.updatedAt)) {
        fileStore.set(remote);
      }
      lastSentUpdatedAt = remote.updatedAt;
    }
    await gcOrphanPhotos();
    syncState.set({ kind: 'idle' });
  } catch (e) {
    syncState.set({ kind: 'error', message: String(e) });
  }
}

export function scheduleUpload(delayMs = 2500): void {
  if (!get(authState).token) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { void doUpload(); }, delayMs);
}

async function doUpload(): Promise<void> {
  const local = get(fileStore);
  if (local.updatedAt === lastSentUpdatedAt) return;
  syncState.set({ kind: 'syncing' });
  try {
    if (cachedFileId) {
      const remoteTime = await fetchModifiedTime(cachedFileId);
      if (conflictDecision(lastSentUpdatedAt ?? local.updatedAt, remoteTime) === 'conflict') {
        syncState.set({ kind: 'conflict' });
        return;
      }
    }
    const id = await uploadAppFile(local, cachedFileId);
    cachedFileId = id;
    lastSentUpdatedAt = local.updatedAt;
    syncState.set({ kind: 'idle' });
  } catch (e) {
    syncState.set({ kind: 'error', message: String(e) });
  }
}

export async function forceOverwrite(): Promise<void> {
  if (!get(authState).token) return;
  const local = get(fileStore);
  const id = await uploadAppFile(local, cachedFileId);
  cachedFileId = id;
  lastSentUpdatedAt = local.updatedAt;
  syncState.set({ kind: 'idle' });
}

export async function refreshFromRemote(): Promise<void> {
  await hydrateFromDrive();
}

// Trigger an upload whenever the file store changes.
fileStore.subscribe(() => { scheduleUpload(); });
