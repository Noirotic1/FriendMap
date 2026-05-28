import { describe, it, expect, vi, beforeEach } from 'vitest';
import { searchAddress, reverseGeocode } from '../../src/map/geocode';

beforeEach(() => { (globalThis as { fetch?: unknown }).fetch = vi.fn(); });

describe('searchAddress', () => {
  it('returns parsed results from Mapbox features', async () => {
    (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        features: [{ place_name: '1 X St, Somewhere', center: [2.0, 1.0] }],
      }),
    });
    const r = await searchAddress('1 X');
    expect(r).toEqual([{ label: '1 X St, Somewhere', lat: 1.0, lng: 2.0 }]);
  });

  it('returns empty on http error', async () => {
    (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: false });
    expect(await searchAddress('x')).toEqual([]);
  });

  it('returns empty for empty query', async () => {
    expect(await searchAddress('   ')).toEqual([]);
  });
});

describe('reverseGeocode', () => {
  it('returns place_name from the first feature', async () => {
    (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({ features: [{ place_name: '12 Maple St', center: [2, 1] }] }),
    });
    expect(await reverseGeocode(1, 2)).toBe('12 Maple St');
  });

  it('returns undefined when no features', async () => {
    (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true, json: async () => ({ features: [] }),
    });
    expect(await reverseGeocode(1, 2)).toBeUndefined();
  });
});
