import { useEffect, useRef } from "react";

type Opts = {
  ready: boolean;
  duration: number;
  /** Progress to hold at until the desert is ready (or the hard cap passes). */
  holdAt: number;
  cap?: number;
  frozen?: number;
  reduced: boolean;
  onProgress: (p: number) => void;
  onDone: () => void;
};

/** Drives a 0..1 timeline; holds at `holdAt` until ready, then completes. */
export function useLoaderClock(opts: Opts) {
  const ref = useRef(opts);
  useEffect(() => {
    ref.current = opts;
  });
  const { frozen, reduced } = opts;

  useEffect(() => {
    if (frozen !== undefined) {
      // keep redrawing the frozen frame: some intros depend on things that mount later
      let raf = 0;
      const again = () => {
        ref.current.onProgress(frozen);
        raf = requestAnimationFrame(again);
      };
      again();
      if (frozen >= 1) ref.current.onDone();
      return () => cancelAnimationFrame(raf);
    }
    let raf = 0;
    let p = 0;
    let released = false;
    const start = performance.now();
    let last = start;
    const tick = (now: number) => {
      const o = ref.current;
      const dt = Math.min(now - last, 100);
      last = now;
      if (!released && (o.ready || now - start >= (o.cap ?? 3500)))
        released = true;
      const duration = reduced ? 450 : o.duration;
      const hold = reduced ? 0 : o.holdAt;
      p += dt / duration;
      if (!released) p = Math.min(p, hold);
      if (p >= 1) {
        o.onProgress(1);
        o.onDone();
        return;
      }
      o.onProgress(p);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frozen, reduced]);
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = ((ax * t + bx) * t + cx) * t - x;
      const d = (3 * ax * t + 2 * bx) * t + cx;
      if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    return ((ay * t + by) * t + cy) * t;
  };
}
