import { describe, it, expect } from 'vitest';
import { findFileQuery, parseFindResponse, multipartBody } from '../../src/drive-sync/api';

describe('findFileQuery', () => {
  it('builds a Drive q parameter for the named file', () => {
    expect(findFileQuery('friendmap.json')).toBe(
      "name='friendmap.json' and 'appDataFolder' in parents and trashed=false"
    );
  });
});

describe('parseFindResponse', () => {
  it('returns first file id or undefined', () => {
    expect(parseFindResponse({ files: [{ id: 'abc', name: 'x' }] })).toBe('abc');
    expect(parseFindResponse({ files: [] })).toBeUndefined();
  });
});

describe('multipartBody', () => {
  it('wraps metadata + content with a boundary', () => {
    const out = multipartBody({ name: 'friendmap.json', parents: ['appDataFolder'] }, '{"a":1}');
    expect(out.body).toContain('Content-Type: application/json');
    expect(out.body).toContain('"a":1');
    expect(out.contentType).toContain('multipart/related; boundary=');
  });
});
