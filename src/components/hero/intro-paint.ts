import { bridge } from "./bridge";
import { rng } from "./loop";
import { sample, STRIDE, type Samples } from "./sample-text";

/** Intro timeline in seconds. */
export const INTRO = {
  fadeIn: [0.1, 0.5],
  denoise: [0.4, 2.8],
  cross: [2.9, 3.4],
  /** Hand-off: every grain of the name flies onto its 3D twin while the model starts generating. */
  hand: [3.5, 5.8],
} as const;
/** When the 3D model starts generating, in intro seconds. */
export const MODEL_START = INTRO.hand[0];
/**
 * Every time round after the first, the name forms again out of the model's fog: its
 * grains fade in where the fog's particles are (`grains`), then condense into the name
 * as on the first visit while the fog thins away behind them (`fog`). Seconds into the
 * loop.
 */
export const REFORM = { grains: [0, 0.6], fog: [0.3, 2] } as const;

/**
 * Once the name stands solid, its letters pop one at a time, left to right: each one
 * swells and is gone, and its grains burst out of it and drift into the model's fog.
 * `start` is the first pop, `out` how long a letter takes to pop, `fly` a grain's trip
 * into the fog (the last must land by the end of the hand-off). Seconds.
 */
const POP = { start: INTRO.hand[0] + 0.2, stagger: 0.07, out: 0.22, fly: 1.25 };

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

type Span = { text: string; x: number; alpha: "hi" | "word" };
/** One letter of the name: where it is drawn, its centre, and when it pops. */
type Letter = { ch: string; x: number; cx: number; cy: number; at: number };
export type IntroState = {
  s: Samples;
  nz: Float32Array;
  letters: Letter[];
  /** For each grain, the letter it belongs to (an index into `letters`). */
  owner: Uint16Array;
  font: string;
  letterSpacing: string;
  baseline: number;
  spans: Span[];
};

/** Samples the laid-out headline (same sampler the live intro uses). */
export async function prepareIntro(
  head: HTMLElement,
  hi: HTMLElement,
  word: HTMLElement,
  w: number,
  h: number,
  dpr: number,
): Promise<IntroState> {
  // seeded, so the grain is the same every time; passed in rather than swapped into
  // Math.random, which two samplings in flight at once (a resize while the font loads)
  // would leave swapped for good
  const r = rng(7);
  const s = await sample(head, word, w, h, dpr, w < 640 ? 6000 : 15000, r);
  const nz = new Float32Array(s.n * 2);
  for (let i = 0; i < s.n; i++) {
    nz[i * 2] = (r() * 1.08 - 0.04) * w;
    nz[i * 2 + 1] = (r() * 1.08 - 0.04) * h;
  }
  const cs = getComputedStyle(head);
  const ctx = document.createElement("canvas").getContext("2d")!;
  const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  ctx.font = font;
  const letterSpacing =
    cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
  (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
    letterSpacing;
  const range = document.createRange();
  range.selectNodeContents(head);
  const rr = range.getBoundingClientRect();
  const wr = word.getBoundingClientRect();
  const baseline =
    rr.top + ctx.measureText(head.textContent ?? "").fontBoundingBoxAscent;
  const spans: Span[] = [
    {
      text: hi.textContent ?? "",
      x: hi.getBoundingClientRect().left,
      alpha: "hi",
    },
    { text: word.textContent ?? "", x: wr.left, alpha: "word" },
  ];

  // The letters, in reading order. A letter sits where the kerned line puts it: the
  // width of the text up to and including it, less its own advance.
  const boxes: [number, number][] = [];
  const letters: Letter[] = [];
  const mid = baseline - parseFloat(cs.fontSize) * 0.36;
  for (const sp of spans)
    for (let i = 0; i < sp.text.length; i++) {
      const ch = sp.text[i];
      if (!ch.trim()) continue;
      const adv = ctx.measureText(ch).width;
      const x = sp.x + ctx.measureText(sp.text.slice(0, i + 1)).width - adv;
      boxes.push([x, x + adv]);
      letters.push({ ch, x, cx: x + adv / 2, cy: mid, at: 0 });
    }
  // the last letter's grains must still reach the fog before the hand-off ends
  const stagger = Math.min(
    POP.stagger,
    (INTRO.hand[1] - POP.start - POP.fly - 0.08) /
      Math.max(1, letters.length - 1),
  );
  letters.forEach((l, k) => (l.at = POP.start + k * stagger));
  // each grain belongs to the letter whose box holds it, or failing that the nearest
  const owner = new Uint16Array(s.n);
  for (let i = 0; i < s.n; i++) {
    const gx = s.d[i * STRIDE];
    let best = 0;
    let gap = Infinity;
    boxes.forEach(([a, b], k) => {
      const g = gx < a ? a - gx : gx > b ? gx - b : 0;
      if (g < gap) {
        gap = g;
        best = k;
      }
    });
    owner[i] = best;
  }

  return {
    s,
    nz,
    letters,
    owner,
    font,
    letterSpacing,
    baseline,
    spans,
  };
}

/**
 * Paints the 2D intro at intro time `t` (seconds) over the already-rendered 3D frame.
 * `again` marks a repeat: the grains set out from the model's fog, not from the dark.
 */
export function paintIntro(
  ctx: CanvasRenderingContext2D,
  st: IntroState,
  t: number,
  again = false,
) {
  const { s, nz } = st;
  const { w, d, n, bucket } = s;
  if (t >= INTRO.hand[1]) return;
  const fadeIn = again
    ? smooth(REFORM.grains[0], REFORM.grains[1], t)
    : smooth(INTRO.fadeIn[0], INTRO.fadeIn[1], t);
  const dom = smooth(INTRO.cross[0], INTRO.cross[1], t);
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
      const L = st.letters[st.owner[i]];
      const since = t - (L ? L.at : INTRO.hand[0]);
      if (since > 0) {
        // The grain's letter has popped. It chases its 3D twin; the pull's velocity is
        // zero at q = 1, so it arrives moving exactly as its twin does, then fades in.
        const q = smoother(clamp01((since - r3 * 0.06) / POP.fly));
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
        // the pop: first the grains burst out of their letter, fast, then the fog takes them
        let bx = 0;
        let by = 0;
        if (L) {
          const e = 1 - (1 - clamp01(since / 0.4)) ** 3;
          const dx = sx - L.cx;
          const dy = sy - L.cy;
          const k = (e * (1 - q) * (10 + 22 * r1)) / (Math.hypot(dx, dy) || 1);
          bx = dx * k;
          by = dy * k;
        }
        x = sx + (tx - sx) * q + bend + bx;
        y = sy + (ty - sy) * q + Math.sin(q * Math.PI) * (r3 - 0.5) * 50 + by;
        sgl *= 1 - q;
        mul = smooth(0, 0.08, since) * (1 - smooth(0.82, 1, q));
      } else {
        mul = 1 - dom;
        const nl = Math.cos((sgl * Math.PI) / 2) ** 2;
        // on a repeat each grain sets out from its 3D twin in the fog, the same twin it
        // flies back to, and rides along with it until it condenses into the name
        let fx = ex;
        let fy = ey;
        if (
          again &&
          cnt &&
          nl > 0.001 &&
          mul > 0.01 &&
          bridge.project!((i * 7919) % cnt, proj)
        ) {
          fx = proj[0];
          fy = proj[1];
        }
        const jit = 5 * nl;
        const p = t / 6;
        x = d[o] + (fx - d[o]) * nl + Math.sin(p * 61 + r1 * 40) * jit;
        y = d[o + 1] + (fy - d[o + 1]) * nl + Math.cos(p * 53 + r3 * 40) * jit;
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

  // the crisp headline, which the site's DOM text matches exactly; it fills in whole
  ctx.save();
  ctx.font = st.font;
  (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
    st.letterSpacing;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#faf9f5";
  if (t < POP.start || !st.letters.length) {
    if (dom > 0.005)
      for (const sp of st.spans) {
        ctx.globalAlpha = dom;
        ctx.fillText(sp.text, sp.x, st.baseline);
      }
  } else {
    // then pops a letter at a time, left to right: it swells and is gone in a blink
    for (const l of st.letters) {
      const p = (t - l.at) / POP.out;
      if (p >= 1) continue;
      if (p <= 0) {
        ctx.globalAlpha = dom;
        ctx.fillText(l.ch, l.x, st.baseline);
        continue;
      }
      const e = 1 - (1 - p) ** 2;
      const k = 1 + 0.16 * e;
      ctx.save();
      ctx.globalAlpha = dom * (1 - e);
      ctx.translate(l.cx, l.cy);
      ctx.scale(k, k);
      ctx.translate(-l.cx, -l.cy);
      ctx.fillText(l.ch, l.x, st.baseline);
      ctx.restore();
    }
  }
  ctx.restore();
}
