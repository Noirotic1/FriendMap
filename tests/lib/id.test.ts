import { describe, it, expect } from 'vitest';
import { newId, deviceId } from '../../src/lib/id';

describe('newId', () => {
  it('returns a 26-character ULID', () => {
    const id = newId();
    expect(id).toMatch(/^[0-9A-Z]{26}$/);
  });
  it('returns sortable monotonic IDs', () => {
    const a = newId();
    const b = newId();
    expect(a < b || a === b).toBe(true);
  });
});

describe('deviceId', () => {
  it('persists across calls', () => {
    const a = deviceId();
    const b = deviceId();
    expect(a).toEqual(b);
  });
});
