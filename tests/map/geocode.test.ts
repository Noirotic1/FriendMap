import { describe, it, expect, vi, beforeEach } from 'vitest';
import { searchAddress, reverseGeocode } from '../../src/map/geocode';

beforeEach(() => { (globalThis as { fetch?: unknown }).fetch = vi.fn(); });

describe('searchAddress', () => {
  it('returns parsed results', async () => {
    (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ([{ display_name: '1 X St', lat: '1.0', lon: '2.0' }]),
    });
    const r = await searchAddress('1 X');
    expect(r).toEqual([{ label: '1 X St', lat: 1.0, lng: 2.0 }]);
  });

  it('returns empty on http error', async () => {
    (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: false });
    expect(await searchAddress('x')).toEqual([]);
  });
});

describe('reverseGeocode', () => {
  it('returns address string', async () => {
    (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true, json: async () => ({ display_name: '12 Maple St' }),
    });
    expect(await reverseGeocode(1, 2)).toBe('12 Maple St');
  });
});
