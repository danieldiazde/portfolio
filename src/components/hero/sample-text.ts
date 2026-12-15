// Samples a headline's own pixels into grains: the name's particles start here.

export type Samples = {
  n: number;
  /** per-particle: tx, ty, r1, r2, r3, size, delay, unused */
  d: Float32Array;
  bucket: Uint8Array;
  /** 1 = belongs to the "Daniel" word */
  word: Uint8Array;
  w: number;
  h: number;
  dpr: number;
};

export const STRIDE = 8;
/** Brightness buckets a grain is dealt into (the painter batches by bucket). */
const BUCKETS = 4;

/** Sample the headline's own pixels with its computed font and measured position. */
export async function sample(
  head: HTMLElement,
  word: HTMLElement,
  w: number,
  h: number,
  dpr: number,
  count: number,
  /** the random source; a seeded one makes the grain repeatable */
  random: () => number = Math.random,
): Promise<Samples> {
  const cs = getComputedStyle(head);
  const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const text = head.textContent ?? "";
  try {
    await Promise.race([
      document.fonts.load(font, text),
      new Promise((r) => setTimeout(r, 1200)),
    ]);
  } catch {
    /* fall back to whatever font is available */
  }
  const range = document.createRange();
  range.selectNodeContents(head);
  const rr = range.getBoundingClientRect();
  const wr = word.getBoundingClientRect();

  // Sample at 2x so grain positions are finer than a CSS pixel, scanning only the text's
  // own box (a full-screen scan is millions of pixels and stalls the first frames).
  const k = 2;
  const pad = 8;
  const ox = Math.max(0, Math.floor(rr.left - pad));
  const oy = Math.max(0, Math.floor(rr.top - pad));
  const off = document.createElement("canvas");
  off.width = Math.ceil((Math.min(w, rr.right + pad) - ox) * k);
  off.height = Math.ceil((Math.min(h, rr.bottom + pad) - oy) * k);
  const ctx = off.getContext("2d", { willReadFrequently: true })!;
  ctx.scale(k, k);
  ctx.translate(-ox, -oy);
  ctx.font = font;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#000";
  (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
    cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
  const m = ctx.measureText(text);
  ctx.fillText(text, rr.left, rr.top + m.fontBoundingBoxAscent);

  const data = ctx.getImageData(0, 0, off.width, off.height).data;
  const pts: number[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  for (let y = 0; y < off.height; y++) {
    for (let x = 0; x < off.width; x++) {
      if (data[(y * off.width + x) * 4 + 3] > 140) {
        const px = x / k + ox;
        pts.push(px, y / k + oy);
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
      }
    }
  }
  const total = pts.length / 2;
  const span = Math.max(1, maxX - minX);
  const d = new Float32Array(count * STRIDE);
  const bucket = new Uint8Array(count);
  const isWord = new Uint8Array(count);
  for (let i = 0; i < count && total > 0; i++) {
    const j = Math.floor(random() * total) * 2;
    const tx = pts[j] + (random() - 0.5) / k;
    const ty = pts[j + 1] + (random() - 0.5) / k;
    const nx = (tx - minX) / span;
    const o = i * STRIDE;
    d[o] = tx;
    d[o + 1] = ty;
    d[o + 2] = random();
    d[o + 3] = random();
    d[o + 4] = random();
    d[o + 5] = 1.0 + Math.pow(random(), 2) * 0.65; // 1.0 - 1.65 css px
    d[o + 6] = 0.004 + nx * 0.1 + random() * 0.04;
    bucket[i] = Math.floor(random() * BUCKETS);
    isWord[i] = tx >= wr.left - 1 && tx <= wr.right + 1 ? 1 : 0;
  }
  return { n: count, d, bucket, word: isWord, w, h, dpr };
}
