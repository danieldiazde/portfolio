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

function tree(): Stroke[] {
  const out: Stroke[] = [];
  const spreads = [0.62, 0.32, 0.16];
  const rec = (p: V3, l: number, sx: number) => {
    out.push({ kind: "node", c: p, r: 0.085 - l * 0.009, w: 2.2 });
    if (l >= 3) return;
    for (const s of [-1, 1]) {
      const c: V3 = [p[0] + s * spreads[l], p[1] - 0.58, p[2] + s * sx * 0.06];
      out.push({ kind: "line", pts: [p, c], w: 0.8 });
      rec(c, l + 1, -sx);
    }
  };
  rec([0, 0.85, 0], 0, 1);
  return out;
}

function network(): Stroke[] {
  const layers = [4, 6, 3];
  const out: Stroke[] = [];
  const zoff = [0.08, -0.06, 0.08];
  const nodes: V3[][] = layers.map((n, li) => {
    const x = -0.85 + (1.7 * li) / (layers.length - 1);
    return Array.from(
      { length: n },
      (_, i) =>
        [
          x,
          (i - (n - 1) / 2) * (n === 3 ? 0.5 : 0.36),
          zoff[li] + (i % 2 ? 0.04 : -0.04),
        ] as V3,
    );
  });
  for (let l = 0; l < layers.length - 1; l++)
    for (const a of nodes[l])
      for (const b of nodes[l + 1])
        out.push({ kind: "line", pts: [a, b], w: 0.16 });
  for (const layer of nodes)
    for (const c of layer) out.push({ kind: "node", c, r: 0.075, w: 3 });
  return out;
}

function surface(): Stroke[] {
  const out: Stroke[] = [];
  const f = (x: number, z: number) => {
    const r = Math.hypot(x, z) * 3.3;
    return (
      -0.15 +
      0.75 * (Math.sin(r) / (r + 0.55)) * 1.6 * Math.exp(-0.35 * r * 0.4)
    );
  };
  const N = 15;
  const M = 44;
  for (let i = 0; i < N; i++) {
    const a = -0.95 + (1.9 * i) / (N - 1);
    const lx: V3[] = [];
    const lz: V3[] = [];
    for (let j = 0; j < M; j++) {
      const b = -0.95 + (1.9 * j) / (M - 1);
      lx.push([b, f(b, a), a]);
      lz.push([a, f(a, b), b]);
    }
    out.push({ kind: "line", pts: lx, w: 1 });
    out.push({ kind: "line", pts: lz, w: 1 });
  }
  // axes with ticks
  const o: V3 = [-1.08, -0.82, -1.08];
  out.push({ kind: "line", pts: [o, [1.1, -0.82, -1.08]], w: 1.6 });
  out.push({ kind: "line", pts: [o, [-1.08, 0.35, -1.08]], w: 1.6 });
  out.push({ kind: "line", pts: [o, [-1.08, -0.82, 1.1]], w: 1.6 });
  for (let i = 1; i < 8; i++) {
    const u = -1.08 + i * 0.27;
    out.push({
      kind: "line",
      pts: [
        [u, -0.82, -1.08],
        [u, -0.9, -1.08],
      ],
      w: 0.6,
    });
    out.push({
      kind: "line",
      pts: [
        [-1.08, -0.82, u],
        [-1.08, -0.9, u],
      ],
      w: 0.6,
    });
  }
  const tx = 0.78;
  const ry = 0.5;
  const rot = (p: V3): V3 => {
    const y1 = p[1] * Math.cos(tx) - p[2] * Math.sin(tx);
    const z1 = p[1] * Math.sin(tx) + p[2] * Math.cos(tx);
    return [
      p[0] * Math.cos(ry) + z1 * Math.sin(ry),
      y1,
      -p[0] * Math.sin(ry) + z1 * Math.cos(ry),
    ];
  };
  return out.map((st) =>
    st.kind === "line" ? { ...st, pts: st.pts.map(rot) } : st,
  );
}

/** Samples `n` grain positions (unit box) along weighted strokes, deterministic. */
export function sampleShape(
  kind: 0 | 1 | 2,
  n: number,
  seed: number,
): Float32Array {
  return sampleStrokes([tree, network, surface][kind](), n, seed);
}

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
