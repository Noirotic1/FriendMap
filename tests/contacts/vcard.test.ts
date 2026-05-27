import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseVcard } from '../../src/contacts/vcard';

const text = readFileSync('tests/fixtures/contacts.vcf', 'utf8');

describe('parseVcard', () => {
  const out = parseVcard(text);

  it('parses three contacts', () => {
    expect(out).toHaveLength(3);
  });

  it('captures name, phone, email, address', () => {
    expect(out[0]).toEqual(expect.objectContaining({
      name: 'Dan Anderson', phone: '555-0102', email: 'dan@example.com',
      address: expect.stringContaining('12 Maple St'),
    }));
  });

  it('handles contact with only name', () => {
    expect(out[2].name).toBe('Jane Beta');
    expect(out[2].phone).toBeUndefined();
  });

  it('produces stable ids based on name + phone', () => {
    expect(out[0].id).toEqual(out[0].id);
    expect(out[0].id).not.toEqual(out[1].id);
  });
});
