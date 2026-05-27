import { describe, it, expect, vi } from 'vitest';
import { detectLongPress } from '../../src/map/longPress';

describe('detectLongPress', () => {
  it('fires after the configured delay', () => {
    vi.useFakeTimers();
    const fire = vi.fn();
    const lp = detectLongPress(fire, 400);
    lp.start({ x: 10, y: 20 });
    vi.advanceTimersByTime(399);
    expect(fire).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2);
    expect(fire).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it('cancels if movement exceeds slop', () => {
    vi.useFakeTimers();
    const fire = vi.fn();
    const lp = detectLongPress(fire, 400, 8);
    lp.start({ x: 0, y: 0 });
    lp.move({ x: 0, y: 20 });
    vi.advanceTimersByTime(500);
    expect(fire).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
