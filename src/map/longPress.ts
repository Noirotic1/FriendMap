export type Pt = { x: number; y: number };
export function detectLongPress(onFire: (p: Pt) => void, delayMs = 500, slopPx = 10) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let origin: Pt | undefined;
  return {
    start(p: Pt) {
      origin = p;
      timer && clearTimeout(timer);
      timer = setTimeout(() => onFire(p), delayMs);
    },
    move(p: Pt) {
      if (!origin || !timer) return;
      const dx = p.x - origin.x, dy = p.y - origin.y;
      if (Math.hypot(dx, dy) > slopPx) { clearTimeout(timer); timer = undefined; }
    },
    end() { timer && clearTimeout(timer); timer = undefined; origin = undefined; },
  };
}
