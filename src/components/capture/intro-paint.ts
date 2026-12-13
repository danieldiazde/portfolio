import { bridge } from "./bridge";
import {
  sample,
  STRIDE,
  type Samples,
} from "@/components/loaders/sand-sunrise";

/** Intro timeline in seconds (baked into the hero's intro video). */
export const INTRO = {
  fadeIn: [0.1, 0.5],
  denoise: [0.4, 2.8],
  cross: [2.9, 3.4],
  /** Hand-off: every grain of the name flies onto its 3D twin while the model starts generating. */
  hand: [3.5, 5.8],
} as const;
/** When the 3D model starts generating, in intro seconds. */
export const MODEL_START = INTRO.hand[0];

const NOISE = [
  [110, 135, 255],
  [165, 115, 255],
  [90, 215, 240],
  [235, 110, 200],
];
const LIT = [
  [205, 240, 255],
  [228, 214, 255],
  [212, 246, 250],
  [250, 220, 240],
];
/** Grain colours, precomputed per noise→lit level so painting builds no strings per frame. */
const LEVELS = 48;
const COLORS = NOISE.map((c0, b) =>
  Array.from({ length: LEVELS + 1 }, (_, l) => {
    const k = l / LEVELS;
    const c1 = LIT[b];
    return `rgb(${(c0[0] + (c1[0] - c0[0]) * k) | 0},${(c0[1] + (c1[1] - c0[1]) * k) | 0},${(c0[2] + (c1[2] - c0[2]) * k) | 0})`;
  }),
);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Quintic smootherstep: zero velocity and acceleration at both ends. */
const smoother = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);

/** Deterministic PRNG so desktop and mobile bakes are repeatable. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Span = { text: string; x: number; alpha: "hi" | "word" };
export type IntroState = {
  s: Samples;
  nz: Float32Array;
  font: string;
  letterSpacing: string;
  baseline: number;
  spans: Span[];
  /** "Daniel" in CSS px of the capture viewport, for placing the site's wordmark over the video. */
  word: {
    left: number;
    top: number;
    width: number;
    height: number;
    fontSize: number;
  };
};

/** Samples the laid-out headline (same sampler the live intro uses). */
export async function prepareIntro(
  head: HTMLElement,
  hi: HTMLElement,
  word: HTMLElement,
  dot: HTMLElement,
  w: number,
  h: number,
  dpr: number,
): Promise<IntroState> {
  const r = rng(7);
  const rand = Math.random;
  Math.random = r; // the shared sampler uses Math.random; make it repeatable
  let s: Samples;
  try {
    s = await sample(head, word, w, h, dpr, w < 640 ? 6000 : 15000);
  } finally {
    Math.random = rand;
  }
  const nz = new Float32Array(s.n * 2);
  for (let i = 0; i < s.n; i++) {
    nz[i * 2] = (r() * 1.08 - 0.04) * w;
    nz[i * 2 + 1] = (r() * 1.08 - 0.04) * h;
  }
  const cs = getComputedStyle(head);
  const ctx = document.createElement("canvas").getContext("2d")!;
  const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  ctx.font = font;
  const range = document.createRange();
  range.selectNodeContents(head);
  const rr = range.getBoundingClientRect();
  const wr = word.getBoundingClientRect();
  return {
    s,
    nz,
    font,
    letterSpacing: cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing,
    baseline:
      rr.top + ctx.measureText(head.textContent ?? "").fontBoundingBoxAscent,
    spans: [
      {
        text: hi.textContent ?? "",
        x: hi.getBoundingClientRect().left,
        alpha: "hi",
      },
      { text: word.textContent ?? "", x: wr.left, alpha: "word" },
      {
        text: dot.textContent ?? "",
        x: dot.getBoundingClientRect().left,
        alpha: "hi",
      },
    ],
    word: {
      left: wr.left,
      top: wr.top,
      width: wr.width,
      height: wr.height,
      fontSize: parseFloat(cs.fontSize),
    },
  };
}

/** Paints the 2D intro at intro time `t` (seconds) over the already-rendered 3D frame. */
export function paintIntro(
  ctx: CanvasRenderingContext2D,
  st: IntroState,
  t: number,
) {
  const { s, nz } = st;
  const { w, d, n, bucket } = s;
  if (t >= INTRO.hand[1]) return;
  const fadeIn = smooth(INTRO.fadeIn[0], INTRO.fadeIn[1], t);
  const dom = smooth(INTRO.cross[0], INTRO.cross[1], t);
  const hq = clamp01((t - INTRO.hand[0]) / (INTRO.hand[1] - INTRO.hand[0]));
  const drift = (t / 6) * 18;
  const span = INTRO.denoise[1] - INTRO.denoise[0] - 0.96;
  const cxs = w / 2;
  const proj: [number, number] = [0, 0];
  const cnt = bridge.project ? bridge.count : 0;

  let last = "";
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let b = 0; b < NOISE.length; b++) {
    for (let i = 0; i < n; i++) {
      if (bucket[i] % NOISE.length !== b) continue;
      const o = i * STRIDE;
      const r1 = d[o + 2];
      const r3 = d[o + 4];
      let sgl = clamp01((t - INTRO.denoise[0] - r3 * 0.96) / span);
      sgl = sgl * sgl * (3 - 2 * sgl);
      const ex = nz[i * 2] + Math.sin(r1 * 40) * drift;
      const ey = nz[i * 2 + 1] + Math.cos(r3 * 40) * drift;
      let x: number;
      let y: number;
      let mul: number;
      if (hq > 0) {
        // chase the 3D twin; the pull's velocity is zero at q = 1, so the grain arrives
        // moving exactly as its twin does, then fades into it
        const q = smoother(clamp01((hq - r3 * 0.22) / 0.72));
        const sx = d[o];
        const sy = d[o + 1];
        let tx = ex;
        let ty = ey;
        if (cnt && bridge.project!((i * 7919) % cnt, proj)) {
          tx = proj[0];
          ty = proj[1];
        }
        const bend =
          Math.sin(q * Math.PI) * (sx < cxs ? -1 : 1) * (18 + 40 * r1);
        x = sx + (tx - sx) * q + bend;
        y = sy + (ty - sy) * q + Math.sin(q * Math.PI) * (r3 - 0.5) * 50;
        sgl *= 1 - q;
        mul = smooth(0, 0.06, hq) * (1 - smooth(0.82, 1, q));
      } else {
        mul = 1 - dom;
        const nl = Math.cos((sgl * Math.PI) / 2) ** 2;
        const jit = 5 * nl;
        const p = t / 6;
        x = d[o] + (ex - d[o]) * nl + Math.sin(p * 61 + r1 * 40) * jit;
        y = d[o + 1] + (ey - d[o + 1]) * nl + Math.cos(p * 53 + r3 * 40) * jit;
      }
      if (mul <= 0.01) continue;
      const a = Math.sin((sgl * Math.PI) / 2);
      const bb = Math.cos((sgl * Math.PI) / 2);
      const col = COLORS[b][Math.round(a * a * LEVELS)];
      if (col !== last) ctx.fillStyle = last = col;
      ctx.globalAlpha = fadeIn * mul * (0.3 + 0.7 * a * a);
      const sz = d[o + 5] * (0.85 + 0.25 * bb);
      ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
    }
  }
  ctx.restore();

  // the crisp headline, which the site's DOM text matches exactly
  const hiA = dom * (1 - smooth(0, 0.1, hq));
  const wordA = hiA; // the whole name dissolves into its grains
  ctx.save();
  ctx.font = st.font;
  (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
    st.letterSpacing;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#faf9f5";
  for (const sp of st.spans) {
    const a = sp.alpha === "hi" ? hiA : wordA;
    if (a <= 0.005) continue;
    ctx.globalAlpha = a;
    ctx.fillText(sp.text, sp.x, st.baseline);
  }
  ctx.restore();
}
