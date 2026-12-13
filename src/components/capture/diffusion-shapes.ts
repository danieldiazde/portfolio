import { rng } from "./loop";
import { sampleStrokes, type Stroke, type V3 } from "./sketch-shapes";

/** A 3D multilayer perceptron: square grids of neurons, fully connected layer to layer. */
function network(): Stroke[] {
  const grids = [3, 4, 4, 2];
  const out: Stroke[] = [];
  const layers: V3[][] = grids.map((g, li) => {
    const x = -1.25 + (2.5 * li) / (grids.length - 1);
    const pts: V3[] = [];
    const sp = 0.42;
    for (let i = 0; i < g; i++)
      for (let j = 0; j < g; j++)
        pts.push([x, (i - (g - 1) / 2) * sp, (j - (g - 1) / 2) * sp]);
    return pts;
  });
  for (let l = 0; l < layers.length - 1; l++)
    for (const a of layers[l])
      for (const b of layers[l + 1])
        out.push({ kind: "line", pts: [a, b], w: 0.2 });
  for (const layer of layers)
    for (const c of layer) out.push({ kind: "node", c, r: 0.06, w: 1.4 });
  return out;
}

/** A loss landscape as a wireframe, with a momentum descent path into its minimum. */
function landscape(): Stroke[] {
  const f = (x: number, z: number) =>
    -0.62 * Math.exp(-((x - 0.3) ** 2 + (z + 0.25) ** 2) / 0.2) -
    0.34 * Math.exp(-((x + 0.5) ** 2 + (z - 0.45) ** 2) / 0.12) +
    0.1 * Math.sin(2.6 * x) * Math.cos(2.3 * z) +
    0.12 * (x * x + z * z);
  const out: Stroke[] = [];
  const N = 17;
  const M = 56;
  for (let i = 0; i < N; i++) {
    const a = -1 + (2 * i) / (N - 1);
    const lx: V3[] = [];
    const lz: V3[] = [];
    for (let j = 0; j < M; j++) {
      const b = -1 + (2 * j) / (M - 1);
      lx.push([b, f(b, a), a]);
      lz.push([a, f(a, b), b]);
    }
    out.push({ kind: "line", pts: lx, w: 0.7 });
    out.push({ kind: "line", pts: lz, w: 0.7 });
  }
  // gradient descent with momentum from a far corner
  let x = -0.88;
  let z = 0.9;
  let vx = 0;
  let vz = 0;
  const path: V3[] = [];
  const h = 1e-3;
  for (let k = 0; k < 140; k++) {
    path.push([x, f(x, z) + 0.025, z]);
    const gx = (f(x + h, z) - f(x - h, z)) / (2 * h);
    const gz = (f(x, z + h) - f(x, z - h)) / (2 * h);
    vx = 0.86 * vx - 0.035 * gx;
    vz = 0.86 * vz - 0.035 * gz;
    x += vx;
    z += vz;
  }
  out.push({ kind: "line", pts: path, w: 4 });
  out.push({ kind: "node", c: path[path.length - 1], r: 0.06, w: 4 });
  return out;
}

/** Self-attention: a ring of tokens with weighted arcs between them. */
function attention(): Stroke[] {
  const n = 10;
  const r = rng(7);
  const out: Stroke[] = [];
  const tok: V3[] = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [Math.cos(a), -0.35, Math.sin(a)];
  });
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const d = Math.min(j - i, n - (j - i));
      const w = d === 1 ? 1 : r() < 0.42 ? 0.25 + r() * 0.75 : 0;
      if (!w) continue;
      const A = tok[i];
      const B = tok[j];
      const chord = Math.hypot(A[0] - B[0], A[2] - B[2]);
      const C: V3 = [
        (A[0] + B[0]) * 0.3,
        -0.35 + 0.25 + 0.55 * chord,
        (A[2] + B[2]) * 0.3,
      ];
      const pts: V3[] = [];
      for (let k = 0; k <= 32; k++) {
        const t = k / 32;
        const u = 1 - t;
        pts.push([
          u * u * A[0] + 2 * u * t * C[0] + t * t * B[0],
          u * u * A[1] + 2 * u * t * C[1] + t * t * B[1],
          u * u * A[2] + 2 * u * t * C[2] + t * t * B[2],
        ]);
      }
      out.push({ kind: "line", pts, w: 0.25 + 0.9 * w });
    }
  // each token is a short stack of embedding cells
  for (const c of tok)
    for (let k = 0; k < 4; k++)
      out.push({
        kind: "node",
        c: [c[0], c[1] - 0.17 * k, c[2]],
        r: 0.05,
        w: 2.2,
      });
  return out;
}

/** A convolutional net: feature-map stacks that shrink in size and grow in depth. */
function convnet(): Stroke[] {
  const out: Stroke[] = [];
  const square = (x: number, h: number): V3[] => [
    [x, -h, -h],
    [x, h, -h],
    [x, h, h],
    [x, -h, h],
    [x, -h, -h],
  ];
  const stages = [
    { h: 0.75, maps: 1, gap: 0 },
    { h: 0.55, maps: 4, gap: 0.07 },
    { h: 0.36, maps: 7, gap: 0.06 },
    { h: 0.2, maps: 10, gap: 0.05 },
  ];
  let x = -1.3;
  let prev: { x: number; h: number } | null = null;
  for (const st of stages) {
    for (let m = 0; m < st.maps; m++) {
      out.push({ kind: "line", pts: square(x + m * st.gap, st.h), w: 1 });
      if (m === 0) {
        // a faint grid inside the first map of each stack
        const g = 4;
        for (let i = 1; i < g; i++) {
          const u = -st.h + (2 * st.h * i) / g;
          out.push({
            kind: "line",
            pts: [
              [x, u, -st.h],
              [x, u, st.h],
            ],
            w: 0.35,
          });
          out.push({
            kind: "line",
            pts: [
              [x, -st.h, u],
              [x, st.h, u],
            ],
            w: 0.35,
          });
        }
      }
    }
    if (prev) {
      // receptive field: a small window projecting onto the next stack
      const r = prev.h * 0.3;
      const c: V3 = [prev.x, prev.h * 0.25, -prev.h * 0.2];
      for (const [dy, dz] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        out.push({
          kind: "line",
          pts: [
            [c[0], c[1] + dy * r, c[2] + dz * r],
            [x, c[1] * 0.4, c[2] * 0.4],
          ],
          w: 0.6,
        });
    }
    prev = { x: x + (st.maps - 1) * st.gap, h: st.h };
    x = prev.x + 0.55;
  }
  // dense head
  for (let i = 0; i < 8; i++)
    out.push({ kind: "node", c: [x, (i - 3.5) * 0.13, 0], r: 0.04, w: 1.2 });
  return out;
}

/** A swiss-roll manifold, the classic picture of low-dimensional structure in data. */
function manifold(): Stroke[] {
  const out: Stroke[] = [];
  const at = (t: number, y: number): V3 => [
    t * Math.cos(t) * 0.11,
    y,
    t * Math.sin(t) * 0.11,
  ];
  const t0 = 1.5 * Math.PI;
  const t1 = 4.5 * Math.PI;
  for (let i = 0; i < 9; i++) {
    const y = -0.7 + (1.4 * i) / 8;
    const pts: V3[] = [];
    for (let k = 0; k <= 160; k++) pts.push(at(t0 + ((t1 - t0) * k) / 160, y));
    out.push({ kind: "line", pts, w: 1 });
  }
  for (let k = 0; k <= 40; k++) {
    const t = t0 + ((t1 - t0) * k) / 40;
    out.push({ kind: "line", pts: [at(t, -0.7), at(t, 0.7)], w: 0.55 });
  }
  return out;
}

/** A binary decision tree, each level splitting on the other axis. */
function decisionTree(): Stroke[] {
  const out: Stroke[] = [];
  const rec = (p: V3, l: number, spread: number) => {
    out.push({ kind: "node", c: p, r: 0.07 - l * 0.01, w: 1.6 });
    if (l >= 4) return;
    for (const s of [-1, 1]) {
      const c: V3 =
        l % 2 === 0
          ? [p[0] + s * spread, p[1] - 0.48, p[2]]
          : [p[0], p[1] - 0.48, p[2] + s * spread];
      out.push({ kind: "line", pts: [p, [p[0], p[1] - 0.2, p[2]], c], w: 0.9 });
      rec(c, l + 1, spread * (l % 2 === 0 ? 1 : 0.55));
    }
  };
  rec([0, 1, 0], 0, 0.85);
  return out;
}

/** Recenters a sampled cloud on its bounding box and scales it to radius `R`. */
function fit(p: Float32Array, R: number) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], p[i + k]);
      hi[k] = Math.max(hi[k], p[i + k]);
    }
  const c = lo.map((l, k) => (l + hi[k]) / 2);
  let m = 0;
  for (let i = 0; i < p.length; i += 3)
    m = Math.max(m, Math.hypot(p[i] - c[0], p[i + 1] - c[1], p[i + 2] - c[2]));
  const s = R / m;
  for (let i = 0; i < p.length; i += 3)
    for (let k = 0; k < 3; k++) p[i + k] = (p[i + k] - c[k]) * s;
  return p;
}

export const FIGURES = [
  network,
  landscape,
  attention,
  convnet,
  manifold,
  decisionTree,
];

/** `n` points on figure `k`, centered on the origin within radius 1.25. */
export function sampleFigure(k: number, n: number, seed: number) {
  return fit(sampleStrokes(FIGURES[k](), n, seed), 1.25);
}

/* ---- Project figures: one shape per project, for the Projects banners ---- */

/**
 * Archer: a wide implied-volatility surface (the smile across strike, flattening with
 * maturity) with a realised-volatility series, clustered like GARCH, running behind it.
 */
function volSurface(): Stroke[] {
  const vol = (k: number, u: number) =>
    0.18 + 0.42 * k * k * (1.15 - 0.6 * u) - 0.14 * k * (1 - 0.5 * u);
  const P = (k: number, u: number): V3 => [
    k * 2.6,
    (vol(k, u) - 0.32) * 2.0,
    u * 1.3 - 0.65,
  ];
  const out: Stroke[] = [];
  const N = 13;
  const M = 64;
  for (let i = 0; i < N; i++) {
    const a = i / (N - 1);
    const across: V3[] = [];
    for (let j = 0; j < M; j++) across.push(P(-1 + (2 * j) / (M - 1), a));
    out.push({ kind: "line", pts: across, w: 0.7 });
  }
  for (let i = 0; i < 25; i++) {
    const k = -1 + (2 * i) / 24;
    const along: V3[] = [];
    for (let j = 0; j < 20; j++) along.push(P(k, j / 19));
    out.push({ kind: "line", pts: along, w: 0.7 });
  }
  const smile: V3[] = [];
  for (let j = 0; j < 90; j++) {
    const p = P(-1 + (2 * j) / 89, 0);
    smile.push([p[0], p[1] + 0.02, p[2]]);
  }
  out.push({ kind: "line", pts: smile, w: 3.2 });
  // realised vol: a GARCH(1,1) path, so shocks cluster, drawn on a plane behind
  const r = rng(7);
  const series: V3[] = [];
  let s2 = 0.0001;
  let e = 0;
  for (let t = 0; t < 260; t++) {
    s2 = 0.000004 + 0.1 * e * e + 0.86 * s2;
    const z = (r() + r() + r() + r() - 2) * 1.7;
    e = Math.sqrt(s2) * z;
    series.push([-2.6 + (5.2 * t) / 259, 0.95 + Math.sqrt(s2) * 18, 1.05]);
  }
  out.push({ kind: "line", pts: series, w: 1.6 });
  return out;
}

/** Irongrad: an autograd graph, leaves on the left flowing op by op into one loss node. */
function autograd(): Stroke[] {
  const r = rng(23);
  const levels = [6, 8, 8, 7, 5, 3, 2, 1];
  const nodes: V3[][] = levels.map((m, li) => {
    const x = -3 + (6 * li) / (levels.length - 1);
    return Array.from({ length: m }, (_, i) => {
      const y = m === 1 ? 0 : -0.62 + (1.24 * i) / (m - 1);
      return [
        x + (r() - 0.5) * 0.12,
        y + (r() - 0.5) * 0.08,
        (r() - 0.5) * 0.7,
      ] as V3;
    });
  });
  const out: Stroke[] = [];
  const edge = (a: V3, b: V3) => {
    // an S-curve, as in a drawn computation graph
    const pts: V3[] = [];
    for (let t = 0; t <= 28; t++) {
      const u = t / 28;
      const s = u * u * (3 - 2 * u);
      pts.push([
        a[0] + (b[0] - a[0]) * u,
        a[1] + (b[1] - a[1]) * s,
        a[2] + (b[2] - a[2]) * s,
      ]);
    }
    out.push({ kind: "line", pts, w: 0.55 });
  };
  for (let l = 0; l < nodes.length - 1; l++) {
    const next = nodes[l + 1];
    nodes[l].forEach((a, i) => {
      const j = Math.round(
        (i / Math.max(1, nodes[l].length - 1)) * (next.length - 1),
      );
      edge(a, next[j]);
      if (r() < 0.5) edge(a, next[Math.min(next.length - 1, j + 1)]);
    });
  }
  nodes.forEach((lv, li) =>
    lv.forEach((c) => {
      const last = li === nodes.length - 1;
      out.push({ kind: "node", c, r: last ? 0.13 : 0.075, w: last ? 3 : 1.6 });
    }),
  );
  return out;
}

/** A small lattice globe at `c`, radius `R`. */
function globeAt(c: V3, R: number): Stroke[] {
  const out: Stroke[] = [];
  const P = (lat: number, lon: number): V3 => [
    c[0] + R * Math.cos(lat) * Math.cos(lon),
    c[1] + R * Math.sin(lat),
    c[2] + R * Math.cos(lat) * Math.sin(lon),
  ];
  for (let i = 1; i < 7; i++) {
    const lat = -Math.PI / 2 + (i * Math.PI) / 7;
    const pts: V3[] = [];
    for (let k = 0; k <= 60; k++) pts.push(P(lat, (k / 60) * Math.PI * 2));
    out.push({ kind: "line", pts, w: 0.8 });
  }
  for (let j = 0; j < 10; j++) {
    const lon = (j / 10) * Math.PI * 2;
    const pts: V3[] = [];
    for (let k = 0; k <= 40; k++)
      pts.push(P(-Math.PI / 2 + (k / 40) * Math.PI, lon));
    out.push({ kind: "line", pts, w: 0.8 });
  }
  return out;
}

/**
 * In the works: the reverse process laid out across the banner, the same globe at
 * five steps from pure noise (left) to fully formed (right), on a timestep axis.
 */
const WORKS_STEPS = 5;
function works(): Stroke[] {
  const out: Stroke[] = [];
  for (let i = 0; i < WORKS_STEPS; i++)
    out.push(...globeAt([-2.6 + (5.2 * i) / (WORKS_STEPS - 1), 0.05, 0], 0.48));
  const axis: V3[] = [
    [-2.9, -0.72, 0],
    [2.9, -0.72, 0],
  ];
  out.push({ kind: "line", pts: axis, w: 0.9 });
  for (let i = 0; i < WORKS_STEPS; i++)
    out.push({
      kind: "node",
      c: [-2.6 + (5.2 * i) / (WORKS_STEPS - 1), -0.72, 0],
      r: 0.035,
      w: 0.6,
    });
  return out;
}

/** Scatter each globe by its step's noise level, so the row reads as denoising. */
function noiseWorks(p: Float32Array, seed: number) {
  const r = rng(seed);
  const g = () => (r() + r() + r() - 1.5) * 1.4;
  for (let i = 0; i < p.length / 3; i++) {
    const x = p[i * 3];
    if (p[i * 3 + 1] < -0.6) continue; // the axis stays crisp
    // fraction of the way through the process: 0 at the left globe, 1 at the right
    const f = Math.min(1, Math.max(0, (x + 3.1) / 6.2));
    const step = Math.round(f * (WORKS_STEPS - 1)) / (WORKS_STEPS - 1);
    const sig = 0.42 * (1 - step) ** 1.6;
    p[i * 3] += g() * sig;
    p[i * 3 + 1] += g() * sig;
    p[i * 3 + 2] += g() * sig;
  }
  return p;
}

/** Each figure with the radius it is fitted to: the wide ones fill more of a banner. */
export const PROJECT_FIGURES = {
  archer: { make: volSurface, r: 2.7 },
  irongrad: { make: autograd, r: 3.0 },
  works: { make: works, r: 2.9 },
};
export type ProjectFigure = keyof typeof PROJECT_FIGURES;

/** Two backdrop glow colours per banner, picked from each figure's palette. */
export const PROJECT_GLOW: Record<ProjectFigure, [RGB3, RGB3]> = {
  archer: [
    [0.05, 0.32, 0.34],
    [0.42, 0.1, 0.12],
  ],
  irongrad: [
    [0.08, 0.2, 0.48],
    [0.36, 0.1, 0.4],
  ],
  works: [
    [0.14, 0.12, 0.5],
    [0.04, 0.3, 0.42],
  ],
};
type RGB3 = [number, number, number];

/** `n` points on a project figure, centred and fitted to its radius. */
export function sampleProjectFigure(
  id: ProjectFigure,
  n: number,
  seed: number,
) {
  const f = PROJECT_FIGURES[id];
  const p = sampleStrokes(f.make(), n, seed);
  return fit(id === "works" ? noiseWorks(p, seed + 1) : p, f.r);
}

type RGB = [number, number, number];
const ramp = (stops: RGB[], x: number): RGB => {
  const t = Math.min(1, Math.max(0, x)) * (stops.length - 1);
  const i = Math.min(Math.floor(t), stops.length - 2);
  const f = t - i;
  return [0, 1, 2].map(
    (c) => stops[i][c] + (stops[i + 1][c] - stops[i][c]) * f,
  ) as RGB;
};

/**
 * A colour per point, so each banner reads at a glance: Archer's surface as a
 * volatility heatmap (calm teal to stressed red), Irongrad's graph as data flowing
 * from cool inputs to a hot loss node, the globe in a cool indigo-to-cyan.
 */
export function colorProjectFigure(id: ProjectFigure, p: Float32Array) {
  const n = p.length / 3;
  const out = new Float32Array(n * 3);
  let ylo = Infinity;
  let yhi = -Infinity;
  let xlo = Infinity;
  let xhi = -Infinity;
  for (let i = 0; i < n; i++) {
    ylo = Math.min(ylo, p[i * 3 + 1]);
    yhi = Math.max(yhi, p[i * 3 + 1]);
    xlo = Math.min(xlo, p[i * 3]);
    xhi = Math.max(xhi, p[i * 3]);
  }
  const heat: RGB[] = [
    [0.1, 0.75, 0.7],
    [0.35, 0.85, 0.45],
    [1.0, 0.75, 0.25],
    [1.0, 0.32, 0.26],
  ];
  const flow: RGB[] = [
    [0.25, 0.7, 1.0],
    [0.45, 0.5, 1.0],
    [0.85, 0.45, 1.0],
    [1.0, 0.45, 0.45],
  ];
  const cool: RGB[] = [
    [0.35, 0.4, 1.0],
    [0.3, 0.8, 1.0],
  ];
  for (let i = 0; i < n; i++) {
    const y = (p[i * 3 + 1] - ylo) / (yhi - ylo || 1);
    const x = (p[i * 3] - xlo) / (xhi - xlo || 1);
    const c =
      id === "archer"
        ? ramp(heat, y)
        : id === "irongrad"
          ? ramp(flow, x)
          : ramp(cool, y);
    out.set(c, i * 3);
  }
  return out;
}
