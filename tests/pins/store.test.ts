import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { pinsStore, addPin, updatePin, deletePin, allPins } from '../../src/pins/store';
import { get } from 'svelte/store';

describe('pins store', () => {
  beforeEach(async () => { await pinsStore.reset(); });

  it('starts empty', () => {
    expect(get(allPins)).toEqual([]);
  });

  it('addPin appends a pin with generated id and timestamps', () => {
    const p = addPin({ lat: 1, lng: 2 });
    const list = get(allPins);
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe(p.id);
    expect(list[0].createdAt).toBeTruthy();
    expect(list[0].updatedAt).toBeTruthy();
    expect(list[0].people).toEqual([]);
    expect(list[0].codes).toEqual([]);
    expect(list[0].tags).toEqual([]);
  });

  it('updatePin merges patch and bumps updatedAt', async () => {
    const p = addPin({ lat: 1, lng: 2 });
    const before = p.updatedAt;
    await new Promise(r => setTimeout(r, 5));
    updatePin(p.id, { householdName: 'X' });
    const after = get(allPins)[0];
    expect(after.householdName).toBe('X');
    expect(after.updatedAt > before).toBe(true);
  });

  it('deletePin removes by id', () => {
    const a = addPin({ lat: 1, lng: 2 });
    addPin({ lat: 3, lng: 4 });
    deletePin(a.id);
    const list = get(allPins);
    expect(list).toHaveLength(1);
    expect(list[0].id).not.toBe(a.id);
  });
});
