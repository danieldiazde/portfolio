import { rng } from "./loop";

export type V3 = [number, number, number];
export type Stroke =
  | { kind: "line"; pts: V3[]; w: number }
  | { kind: "node"; c: V3; r: number; w: number };

const lerp = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const dist = (a: V3, b: V3) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const polyLen = (p: V3[]) => {
  let l = 0;
  for (let i = 1; i < p.length; i++) l += dist(p[i - 1], p[i]);
  return l;
};

const NODE_LEN = 0.28; // length-equivalent weight of a node cluster

/** Samples `n` points along weighted strokes, deterministic. */
export function sampleStrokes(
  strokes: Stroke[],
  n: number,
  seed: number,
): Float32Array {
  const r = rng(seed);
  const wts = strokes.map((s) =>
    s.kind === "line" ? polyLen(s.pts) * s.w : NODE_LEN * s.w,
  );
  const tot = wts.reduce((a, b) => a + b, 0);
  const out = new Float32Array(n * 3);
  let o = 0;
  const gauss = () => (r() + r() + r() - 1.5) * 1.4;
  strokes.forEach((s, si) => {
    const cnt = Math.max(
      si === strokes.length - 1 ? n - o / 3 : Math.round((wts[si] / tot) * n),
      0,
    );
    for (let k = 0; k < cnt && o < n * 3; k++) {
      let p: V3;
      if (s.kind === "line") {
        const u = (k + r() * 0.8) / cnt;
        const idx = u * (s.pts.length - 1);
        const i = Math.min(Math.floor(idx), s.pts.length - 2);
        p = lerp(s.pts[i], s.pts[i + 1], idx - i);
        const j = 0.011;
        p = [p[0] + gauss() * j, p[1] + gauss() * j, p[2] + gauss() * j];
      } else {
        // a small soft cluster: shell-weighted so nodes read as circles
        const th = r() * Math.PI * 2;
        const ph = Math.acos(2 * r() - 1);
        const rad = s.r * (0.55 + 0.45 * Math.cbrt(r()));
        p = [
          s.c[0] + rad * Math.sin(ph) * Math.cos(th),
          s.c[1] + rad * Math.cos(ph),
          s.c[2] + rad * Math.sin(ph) * Math.sin(th),
        ];
      }
      out[o++] = p[0];
      out[o++] = p[1];
      out[o++] = p[2];
    }
  });
  while (o < n * 3) {
    out[o] = out[o - 3];
    o++;
  }
  return out;
}
