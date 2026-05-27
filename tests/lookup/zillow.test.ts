import { describe, it, expect } from 'vitest';
import { zillowSearchUrl } from '../../src/lookup/zillow';

describe('zillowSearchUrl', () => {
  it('builds an encoded Zillow URL', () => {
    expect(zillowSearchUrl('12 Maple St, Anytown TX'))
      .toBe('https://www.zillow.com/homes/12%20Maple%20St%2C%20Anytown%20TX_rb/');
  });
  it('returns undefined for empty address', () => {
    expect(zillowSearchUrl('')).toBeUndefined();
    expect(zillowSearchUrl(undefined)).toBeUndefined();
  });
});
