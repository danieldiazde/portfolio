/** The loss-landscape height field, mirrored exactly in GLSL (LOSS_GLSL). */
const W = [-0.18, 0.98];
const A = [-0.98, -0.18];
const nrm = Math.hypot(W[0], W[1]);
W[0] /= nrm;
W[1] /= nrm;
A[0] = -W[1];
A[1] = W[0];

// center x, center z, amplitude, sigma along wind, sigma across
export const BASINS: number[][] = [
  [-20, -58, -9, 26, 56],
  [34, -98, -12, 30, 70],
  [-44, -146, -13, 36, 84],
  [14, -34, -6, 16, 32],
  [-2, -78, 6.5, 24, 96],
  [8, -120, 7, 26, 110],
  [60, -74, -9, 24, 50],
];

/** Flank start for a descent: along-wind offset from a basin centre. */
export function flankStart(i: number, s: number): [number, number] {
  const [cx, cz, , sq, sr] = BASINS[i];
  return [
    cx + W[0] * sq * 1.3 * s + A[0] * sr * 0.2,
    cz + W[1] * sq * 1.3 * s + A[1] * sr * 0.2,
  ];
}

export function lossH(x: number, z: number): number {
  const q = x * W[0] + z * W[1];
  const r = x * A[0] + z * A[1];
  let h =
    0.8 * Math.sin(q / 34 + 0.9 * Math.sin(r / 120 + 1) + 0.5) +
    0.4 * Math.sin(q / 19 + r / 160 + 2.1) +
    0.25 * Math.sin(q / 52 - r / 90 + 4);
  for (const [cx, cz, a, sq, sr] of BASINS) {
    const dx = x - cx;
    const dz = z - cz;
    const dq = (dx * W[0] + dz * W[1]) / sq;
    const dr = (dx * A[0] + dz * A[1]) / sr;
    h += a * Math.exp(-(dq * dq) - dr * dr);
  }
  return h;
}

export const LOSS_GLSL = /* glsl */ `
float lossH(vec2 p){
  vec2 w = vec2(${W[0].toFixed(6)}, ${W[1].toFixed(6)});
  vec2 a = vec2(${A[0].toFixed(6)}, ${A[1].toFixed(6)});
  float q = dot(p, w), r = dot(p, a);
  float h = .8*sin(q/34. + .9*sin(r/120. + 1.) + .5) + .4*sin(q/19. + r/160. + 2.1) + .25*sin(q/52. - r/90. + 4.);
${BASINS.map(
  ([cx, cz, am, sq, sr]) =>
    `  { vec2 d = p - vec2(${cx.toFixed(1)}, ${cz.toFixed(1)}); float dq = dot(d, w)/${sq.toFixed(1)}, dr = dot(d, a)/${sr.toFixed(1)}; h += ${am.toFixed(2)}*exp(-dq*dq - dr*dr); }`,
).join("\n")}
  return h;
}
`;

/** Deterministic momentum gradient descent; returns n samples at 30 Hz. */
export function descend(
  sx: number,
  sz: number,
  n: number,
  seed: number,
): Float32Array {
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296 - 0.5;
  };
  const out = new Float32Array(n * 3);
  let x = sx;
  let z = sz;
  let vx = 0;
  let vz = 0;
  const e = 0.05;
  const lr = 0.8;
  const mu = 0.93;
  for (let i = 0; i < n; i++) {
    out[i * 3] = x;
    out[i * 3 + 1] = lossH(x, z);
    out[i * 3 + 2] = z;
    const gx = (lossH(x + e, z) - lossH(x - e, z)) / (2 * e);
    const gz = (lossH(x, z + e) - lossH(x, z - e)) / (2 * e);
    vx = mu * vx - lr * gx * 0.1 + rnd() * 0.012;
    vz = mu * vz - lr * gz * 0.1 + rnd() * 0.012;
    x += vx;
    z += vz;
  }
  return out;
}
