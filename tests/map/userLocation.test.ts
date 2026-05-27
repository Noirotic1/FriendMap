import { describe, it, expect } from 'vitest';
import { headingToCssRotation } from '../../src/map/userLocation';

describe('headingToCssRotation', () => {
  it('returns 0deg for north (heading 0)', () => {
    expect(headingToCssRotation(0)).toBe('rotate(0deg)');
  });
  it('returns 90deg for east (heading 90)', () => {
    expect(headingToCssRotation(90)).toBe('rotate(90deg)');
  });
  it('wraps negative values', () => {
    expect(headingToCssRotation(-10)).toBe('rotate(350deg)');
  });
  it('wraps >=360', () => {
    expect(headingToCssRotation(370)).toBe('rotate(10deg)');
  });
});
