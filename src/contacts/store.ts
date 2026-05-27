import { get } from 'svelte/store';
import { fileStore } from '../pins/store';
import type { Contact } from '../lib/types';

export type MergeResult = { added: number; updated: number };

export function mergeContacts(incoming: Contact[]): MergeResult {
  const current = get(fileStore);
  const byId = new Map(current.contacts.map((c) => [c.id, c] as const));
  let added = 0, updated = 0;
  for (const inc of incoming) {
    const existing = byId.get(inc.id);
    if (!existing) {
      byId.set(inc.id, inc);
      added++;
    } else {
      const merged: Contact = {
        ...existing,
        name: inc.name || existing.name,
        phone: inc.phone || existing.phone,
        email: inc.email || existing.email,
        address: inc.address || existing.address,
      };
      if (JSON.stringify(merged) !== JSON.stringify(existing)) {
        byId.set(inc.id, merged);
        updated++;
      }
    }
  }
  fileStore.update((f) => ({ ...f, contacts: [...byId.values()] }));
  return { added, updated };
}
