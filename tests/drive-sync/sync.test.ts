import { describe, it, expect, vi } from 'vitest';
import { syncReducer, conflictDecision } from '../../src/drive-sync/sync';

describe('conflictDecision', () => {
  it('uploads when remote is older', () => {
    expect(conflictDecision('2026-05-27T10:00:00Z', '2026-05-27T09:00:00Z')).toBe('write');
  });
  it('aborts when remote is newer', () => {
    expect(conflictDecision('2026-05-27T10:00:00Z', '2026-05-27T11:00:00Z')).toBe('conflict');
  });
  it('writes when no remote yet', () => {
    expect(conflictDecision('2026-05-27T10:00:00Z', undefined)).toBe('write');
  });
});

describe('syncReducer', () => {
  it('marks as syncing then idle on success', () => {
    let s = { kind: 'idle' as const };
    s = syncReducer(s, { type: 'request' });
    expect(s.kind).toBe('syncing');
    s = syncReducer(s, { type: 'success' });
    expect(s.kind).toBe('idle');
  });
  it('handles conflict state', () => {
    let s = { kind: 'idle' as const };
    s = syncReducer(s, { type: 'request' });
    s = syncReducer(s, { type: 'conflict' });
    expect(s.kind).toBe('conflict');
  });
});
