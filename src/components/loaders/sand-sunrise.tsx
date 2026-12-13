"use client";

import { useReducedMotionSafe as useReducedMotion } from "@/components/lab/use-reduced-motion";
import { useEffect, useRef } from "react";
import type { LoaderProps } from "./types";
import {
  clamp01,
  cubicBezier,
  easeInOut,
  smooth,
  useLoaderClock,
} from "./use-loader-clock";

export type Samples = {
  n: number;
  /** per-particle: tx, ty, r1, r2, r3, size, delay, unused */
  d: Float32Array;
  bucket: Uint8Array;
  /** 1 = belongs to the "Daniel" word that flies to the navbar */
  word: Uint8Array;
  w: number;
  h: number;
  dpr: number;
};

export const STRIDE = 8;
const COOL = [142, 156, 184];
const WARM = [255, 230, 184];
const BRIGHT = [0.72, 0.88, 1.0, 1.14];
const ease = cubicBezier(0.65, 0, 0.35, 1);
// grains accelerate gently, then settle with a long, soft deceleration
const grainEase = cubicBezier(0.3, 0, 0.12, 1);

// Timeline (0..1 over ~4.3 s)
const T_CROSS = [0.58, 0.68] as const; // real DOM headline crossfades over the grains
const T_HAND = [0.7, 0.93] as const; // "Hi, I'm" dissolves, "Daniel" flies to the navbar

/** Sample the headline's own pixels with its computed font and measured position. */
export async function sample(
  head: HTMLElement,
  word: HTMLElement,
  w: number,
  h: number,
  dpr: number,
  count: number,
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
    const j = Math.floor(Math.random() * total) * 2;
    const tx = pts[j] + (Math.random() - 0.5) / k;
    const ty = pts[j + 1] + (Math.random() - 0.5) / k;
    const nx = (tx - minX) / span;
    const o = i * STRIDE;
    d[o] = tx;
    d[o + 1] = ty;
    d[o + 2] = Math.random();
    d[o + 3] = Math.random();
    d[o + 4] = Math.random();
    d[o + 5] = 1.0 + Math.pow(Math.random(), 2) * 0.65; // 1.0 - 1.65 css px
    d[o + 6] = 0.004 + nx * 0.1 + Math.random() * 0.04;
    bucket[i] = Math.floor(Math.random() * BRIGHT.length);
    isWord[i] = tx >= wr.left - 1 && tx <= wr.right + 1 ? 1 : 0;
  }
  return { n: count, d, bucket, word: isWord, w, h, dpr };
}

function place(d: Float32Array, o: number, p: number, w: number, h: number) {
  const tx = d[o];
  const ty = d[o + 1];
  const r1 = d[o + 2];
  const r2 = d[o + 3];
  const r3 = d[o + 4];
  const u = clamp01((p - d[o + 6]) / (0.14 + r2 * 0.06));
  const e = grainEase(u);
  const sx = tx - (w * 0.25 + r3 * w * 0.75);
  const sy = ty + (r2 - 0.5) * h * 0.6;
  return {
    u,
    x: sx + (tx - sx) * e,
    y:
      sy +
      (ty - sy) * e +
      Math.sin(u * Math.PI * (2 + r1 * 2) + r3 * 6.28) * 38 * (1 - e) * (1 - e),
  };
}

/**
 * Pre-dawn: the real (dark) desert is visible and grains form "Hi, I'm Daniel." centred.
 * The sun rises and warms them; the DOM text crossfades in over the grains; then "Hi, I'm"
 * dissolves into drifting sand while "Daniel" flies (FLIP) onto the navbar wordmark.
 */
export function SandSunrise({
  controls,
  fadeRef,
  ready,
  frozen,
  onDone,
  headRef,
  subRef,
  hiRef,
  dotRef,
  wordRef,
  scrimRef,
  navWordRef,
  setNav,
}: LoaderProps) {
  const reduced = !!useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const st = useRef<Samples | null>(null);
  const progress = useRef(0);
  const flip = useRef<{ dx: number; dy: number; s: number } | null>(null);
  const navOn = useRef(false);

  const draw = (p: number) => {
    const cv = canvas.current;
    const s = st.current;
    if (!cv || !s) return;
    const ctx = cv.getContext("2d")!;
    const { w, h, dpr, d, n, bucket, word } = s;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (p >= T_HAND[1]) return;
    const dom = smooth(T_CROSS[0], T_CROSS[1], p);
    const hq = clamp01((p - T_HAND[0]) / (T_HAND[1] - T_HAND[0]));
    const he = ease(hq);
    const dis = smooth(0, 0.22, hq) * (1 - smooth(0.4, 1, hq));
    const warm = smooth(0.28, 0.66, p);
    const lit = 0.4 + 0.6 * smooth(0.25, 0.65, p);
    for (let b = 0; b < BRIGHT.length; b++) {
      const f = BRIGHT[b];
      const c = COOL.map((v, i) =>
        Math.min(255, (v + (WARM[i] - v) * warm) * f),
      );
      ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
      for (let i = 0; i < n; i++) {
        if (bucket[i] !== b) continue;
        const isW = word[i] === 1;
        const mul = isW ? 1 - dom : 1 - dom + dis;
        if (mul <= 0.01) continue;
        const o = i * STRIDE;
        const q = place(d, o, Math.min(p, T_CROSS[1]), w, h);
        const a = smooth(0, 0.1, q.u) * lit * mul;
        if (a <= 0.01) continue;
        const sz = d[o + 5];
        let x = q.x;
        let y = q.y;
        let len = 0;
        if (!isW && hq > 0) {
          const r2 = d[o + 3];
          const r3 = d[o + 4];
          x += Math.pow(he, 1.7) * (w * 0.12 + r2 * w * 0.5);
          y +=
            -Math.pow(he, 1.3) * h * 0.05 * (0.2 + r3) +
            Math.sin(he * 7 + d[o + 2] * 6) * 10 * he;
          len = Math.min(7, Math.pow(he, 1.2) * 12 * (0.3 + r2));
        } else {
          const prev = place(d, o, Math.min(p, T_CROSS[1]) - 0.012, w, h);
          len = Math.min(13, (q.x - prev.x) * 0.6);
        }
        ctx.globalAlpha = a * (len > 1.5 ? 0.6 : 1);
        if (len > 1.5) ctx.fillRect(x - len, y - sz / 2, len + sz, sz);
        else {
          const jx = q.u >= 1 ? Math.sin(p * 40 + d[o + 2] * 20) * 0.18 : 0;
          const jy = q.u >= 1 ? Math.cos(p * 37 + d[o + 3] * 20) * 0.18 : 0;
          ctx.fillRect(x + jx - sz / 2, y + jy - sz / 2, sz, sz);
        }
      }
    }
    ctx.globalAlpha = 1;
  };

  const measureFlip = () => {
    const a = wordRef.current;
    const b = navWordRef.current;
    if (!a || !b) return null;
    a.style.transform = "none";
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    return {
      dx: rb.left - ra.left,
      dy: rb.top - ra.top,
      s: rb.width / ra.width,
    };
  };

  const apply = (p: number) => {
    progress.current = p;
    const sub = subRef.current;
    const setSub = (v: number) => {
      if (!sub) return;
      sub.style.transition = "none";
      sub.style.opacity = String(v);
      sub.style.transform = `translateY(${(1 - v) * 14}px)`;
    };
    if (reduced) {
      controls.current.tod = 1;
      controls.current.exposure = 0.6 + 0.4 * p;
      if (cover.current) cover.current.style.opacity = String(1 - p);
      if (fadeRef.current)
        fadeRef.current.style.opacity = String(smooth(0.2, 1, p));
      if (navWordRef.current) navWordRef.current.style.opacity = "1";
      // the greeting is plain text: undo anything the motion path may have done to it
      const head = headRef.current;
      if (head) {
        head.style.transition = "none";
        head.style.opacity = String(smooth(0.2, 0.8, p));
      }
      if (hiRef.current) hiRef.current.style.opacity = "1";
      if (dotRef.current) dotRef.current.style.opacity = "1";
      if (wordRef.current) {
        wordRef.current.style.transform = "none";
        wordRef.current.style.opacity = "1";
      }
      if (scrimRef.current) scrimRef.current.style.opacity = "1";
      flip.current = null;
      const cv = canvas.current;
      if (cv) cv.getContext("2d")?.clearRect(0, 0, cv.width, cv.height);
      if (p > 0.4 && !navOn.current) {
        navOn.current = true;
        setNav(true);
      }
      setSub(smooth(0.6, 1, p));
      return;
    }
    controls.current.tod = easeInOut(smooth(0.28, 0.68, p));
    controls.current.exposure = 0.8 + 0.2 * smooth(0.5, 0.95, p);
    if (fadeRef.current)
      fadeRef.current.style.opacity = String(smooth(0.55, 1, p));

    const dom = smooth(T_CROSS[0], T_CROSS[1], p);
    const hq = clamp01((p - T_HAND[0]) / (T_HAND[1] - T_HAND[0]));
    const he = ease(hq);
    if (scrimRef.current)
      scrimRef.current.style.opacity = String(
        smooth(0.3, 0.62, p) * (1 - smooth(0.3, 1, hq)),
      );
    if (headRef.current) {
      headRef.current.style.transition = "none";
      headRef.current.style.opacity = String(dom);
    }
    const hiOp = String(1 - smooth(0, 0.22, hq));
    if (hiRef.current) hiRef.current.style.opacity = hiOp;
    if (dotRef.current) dotRef.current.style.opacity = hiOp;

    const word = wordRef.current;
    if (word) {
      if (hq > 0 && hq < 1) {
        flip.current ??= measureFlip();
        const f = flip.current;
        if (f) {
          word.style.transform = `translate(${f.dx * he}px, ${f.dy * he}px) scale(${1 + (f.s - 1) * he})`;
        }
      } else if (hq >= 1) {
        flip.current ??= measureFlip();
        const f = flip.current;
        if (f)
          word.style.transform = `translate(${f.dx}px, ${f.dy}px) scale(${f.s})`;
        // hand over: the navbar wordmark becomes the element
        word.style.opacity = "0";
        if (navWordRef.current) navWordRef.current.style.opacity = "1";
      } else {
        word.style.transform = "none";
        word.style.opacity = "1";
        if (navWordRef.current) navWordRef.current.style.opacity = "0";
      }
    }
    const navNow = p >= T_HAND[0];
    if (navNow !== navOn.current) {
      navOn.current = navNow;
      setNav(navNow);
    }
    setSub(smooth(0.93, 1, p));
    draw(p);
  };

  useEffect(() => {
    // Start dark before the first frame so nothing flashes.
    controls.current.tod = reduced ? 1 : 0;
    controls.current.exposure = reduced ? 0.6 : 0.8;
    if (reduced) return;
    const cv = canvas.current;
    const head = headRef.current;
    const word = wordRef.current;
    if (!cv || !head || !word) return;
    let dead = false;
    (async () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.floor(w * dpr);
      cv.height = Math.floor(h * dpr);
      const s = await sample(head, word, w, h, dpr, w < 640 ? 4500 : 13000);
      if (dead) return;
      st.current = s;
      draw(progress.current);
    })();
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  useLoaderClock({
    ready,
    duration: 4300,
    holdAt: 0.3,
    frozen,
    reduced,
    onDone,
    onProgress: apply,
  });

  return (
    <>
      {/* always mounted (so the tree is identical on server and client); only used when reduced */}
      <div
        ref={cover}
        className="pointer-events-none absolute inset-0 bg-[#14110e]"
        style={{ opacity: 0 }}
      />
      <canvas
        ref={canvas}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
    </>
  );
}
