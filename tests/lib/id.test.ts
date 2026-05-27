import { describe, it, expect } from 'vitest';
import { newId, deviceId } from '../../src/lib/id';

describe('newId', () => {
  it('returns a 26-character ULID', () => {
    const id = newId();
    expect(id).toMatch(/^[0-9A-Z]{26}$/);
  });
  it('returns distinct IDs each call', () => {
    const a = newId(); const b = newId();
    expect(a).not.toEqual(b);
  });
});

describe('deviceId', () => {
  it('persists across calls', () => {
    const a = deviceId();
    const b = deviceId();
    expect(a).toEqual(b);
  });
});
