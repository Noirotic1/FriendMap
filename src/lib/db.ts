import { openDB, type IDBPDatabase } from 'idb';
import type { FriendMapFile } from './types';

const DB_NAME = 'friendmap';
const STORE = 'file';
const KEY = 'current';

let dbp: Promise<IDBPDatabase> | null = null;
function db() {
  if (!dbp) {
    dbp = openDB(DB_NAME, 1, {
      upgrade(d) { if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE); },
    });
  }
  return dbp;
}

export async function loadFile(): Promise<FriendMapFile | undefined> {
  return (await db()).get(STORE, KEY) as Promise<FriendMapFile | undefined>;
}

export async function saveFile(file: FriendMapFile): Promise<void> {
  await (await db()).put(STORE, file, KEY);
}
