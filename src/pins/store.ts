import { writable, derived, get } from 'svelte/store';
import type { Pin, FriendMapFile } from '../lib/types';
import { newId, deviceId } from '../lib/id';
import { loadFile, saveFile } from '../lib/db';

function emptyFile(): FriendMapFile {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    deviceId: deviceId(),
    pins: [],
    contacts: [],
    tags: [],
  };
}

const file = writable<FriendMapFile>(emptyFile());
export const allPins = derived(file, (f) => f.pins);
export const allContacts = derived(file, (f) => f.contacts);
export const fileStore = file;

async function persist() {
  const next = { ...get(file), updatedAt: new Date().toISOString(), deviceId: deviceId() };
  file.set(next);
  await saveFile(next);
}

export const pinsStore = {
  async hydrate() {
    const cached = await loadFile();
    if (cached) file.set(cached);
  },
  async reset() {
    file.set(emptyFile());
    await saveFile(get(file));
  },
};

export function addPin(seed: Partial<Pin> & { lat: number; lng: number }): Pin {
  const now = new Date().toISOString();
  const pin: Pin = {
    id: newId(),
    lat: seed.lat,
    lng: seed.lng,
    address: seed.address,
    householdName: seed.householdName,
    photoFileId: seed.photoFileId,
    people: seed.people ?? [],
    codes: seed.codes ?? [],
    notes: seed.notes,
    tags: seed.tags ?? [],
    createdAt: now,
    updatedAt: now,
  };
  file.update((f) => ({ ...f, pins: [...f.pins, pin] }));
  void persist();
  return pin;
}

export function updatePin(id: string, patch: Partial<Pin>): void {
  file.update((f) => ({
    ...f,
    pins: f.pins.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p)),
  }));
  void persist();
}

export function deletePin(id: string): void {
  file.update((f) => ({ ...f, pins: f.pins.filter((p) => p.id !== id) }));
  void persist();
}

export function getPin(id: string): Pin | undefined {
  return get(file).pins.find((p) => p.id === id);
}
