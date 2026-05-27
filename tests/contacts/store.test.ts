import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { get } from 'svelte/store';
import { pinsStore, allContacts } from '../../src/pins/store';
import { mergeContacts } from '../../src/contacts/store';
import type { Contact } from '../../src/lib/types';

const sample: Contact[] = [
  { id: 'a', name: 'A', phone: '1', source: 'vcard' },
  { id: 'b', name: 'B', source: 'vcard' },
];

describe('mergeContacts', () => {
  beforeEach(async () => { await pinsStore.reset(); });

  it('adds new contacts and reports counts', () => {
    const r = mergeContacts(sample);
    expect(r).toEqual({ added: 2, updated: 0 });
    expect(get(allContacts)).toHaveLength(2);
  });

  it('updates existing contact when a field changes', () => {
    mergeContacts(sample);
    const r = mergeContacts([{ ...sample[0], email: 'a@x' }]);
    expect(r).toEqual({ added: 0, updated: 1 });
    expect(get(allContacts).find(c => c.id === 'a')?.email).toBe('a@x');
  });

  it('does not duplicate when re-importing identical contacts', () => {
    mergeContacts(sample);
    mergeContacts(sample);
    expect(get(allContacts)).toHaveLength(2);
  });
});
