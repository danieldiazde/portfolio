"use client";

import { useReducedMotionSafe as useReducedMotion } from "@/components/lab/use-reduced-motion";
import { useEffect, useRef } from "react";
import type { LoaderProps } from "./types";
import { clamp01, easeInOut, smooth, useLoaderClock } from "./use-loader-clock";

const COLORS = ["#f4dcb8", "#ecc693", "#dfae78", "#fff0d6"];

type Particle = {
  /** Final position: exactly on the real headline glyphs. */
  tx: number;
  ty: number;
  /** Formation position: the same glyphs, larger and centred on screen. */
  fx: number;
  fy: number;
  r1: number;
  r2: number;
  r3: number;
  c: number;
  s: number;
  di: number;
  gd: number;
};

/** Sample the headline's own pixels, using its computed font, size and measured position. */
async function sample(
  head: HTMLElement,
  w: number,
  h: number,
  count: number,
): Promise<Particle[]> {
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

  const off = document.createElement("canvas");
  off.width = Math.ceil(w);
  off.height = Math.ceil(h);
  const ctx = off.getContext("2d", { willReadFrequently: true })!;
  ctx.font = font;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#000";
  const c2 = ctx as CanvasRenderingContext2D & { letterSpacing: string };
  c2.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
  const m = ctx.measureText(text);
  // The DOM content area starts one font-ascent above the baseline.
  const baseline = rr.top + m.fontBoundingBoxAscent;
  ctx.fillText(text, rr.left, baseline);

  const data = ctx.getImageData(0, 0, off.width, off.height).data;
  const pts: number[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  for (let y = 0; y < off.height; y++) {
    for (let x = 0; x < off.width; x++) {
      if (data[(y * off.width + x) * 4 + 3] > 140) {
        pts.push(x, y);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }
  const total = pts.length / 2;
  const span = Math.max(1, maxX - minX);
  const scale = w < 640 ? 1.04 : 1.22;
  const ax = rr.left + rr.width / 2;
  const ay = rr.top + rr.height / 2;
  const out: Particle[] = [];
  for (let i = 0; i < count && total > 0; i++) {
    const k = Math.floor(Math.random() * total) * 2;
    const tx = pts[k] + Math.random();
    const ty = pts[k + 1] + Math.random();
    const nx = (tx - minX) / span;
    out.push({
      tx,
      ty,
      fx: w / 2 + (tx - ax) * scale,
      fy: h / 2 + (ty - ay) * scale,
      r1: Math.random(),
      r2: Math.random(),
      r3: Math.random(),
      c: Math.floor(Math.random() * COLORS.length),
      s: 1.2 + Math.random() * 1.2,
      di: 0.01 + nx * 0.14 + Math.random() * 0.06,
      gd: nx * 0.03 + Math.random() * 0.02,
    });
  }
  return out;
}

/**
 * Sand blows in and forms the greeting, then glides onto the real headline's exact
 * glyphs while the desert brightens behind; the DOM text crossfades in over the grains.
 */
export function SandToName({
  controls,
  ready,
  frozen,
  onDone,
  headRef,
  subRef,
}: LoaderProps) {
  const reduced = !!useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const state = useRef<{
    parts: Particle[];
    w: number;
    h: number;
    dpr: number;
  } | null>(null);
  const progress = useRef(0);

  const draw = (p: number) => {
    const cv = canvas.current;
    const st = state.current;
    if (!cv || !st) return;
    const ctx = cv.getContext("2d")!;
    const { w, h, dpr, parts } = st;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const buckets: number[][] = COLORS.map(() => []);
    const fadeOut = 1 - smooth(0.78, 0.9, p);
    if (fadeOut <= 0) return;
    for (let i = 0; i < parts.length; i++) {
      const q = parts[i];
      const u = clamp01((p - q.di) / (0.22 + q.r2 * 0.08));
      const e = 1 - Math.pow(1 - u, 4);
      const startX = q.fx - (w * 0.3 + q.r3 * w * 0.7);
      const startY = q.fy + (q.r2 - 0.5) * h * 0.5;
      let x = startX + (q.fx - startX) * e;
      let y =
        startY +
        (q.fy - startY) * e +
        Math.sin(u * Math.PI * (2 + q.r1 * 2) + q.r3 * 6.28) *
          46 *
          (1 - e) *
          (1 - e);
      const a = smooth(0, 0.12, u) * fadeOut;
      const g = easeInOut(clamp01((p - 0.58 - q.gd) / 0.2));
      if (g > 0) {
        x += (q.tx - q.fx) * g;
        y += (q.ty - q.fy) * g;
      } else if (u >= 1) {
        x += Math.sin(p * 40 + q.r1 * 20) * 0.25;
        y += Math.cos(p * 37 + q.r2 * 20) * 0.25;
      }
      if (a <= 0.01) continue;
      buckets[q.c].push(x, y, q.s, a);
    }
    for (let c = 0; c < COLORS.length; c++) {
      ctx.fillStyle = COLORS[c];
      const b = buckets[c];
      for (let i = 0; i < b.length; i += 4) {
        ctx.globalAlpha = b[i + 3] * 0.95;
        ctx.fillRect(
          b[i] - b[i + 2] / 2,
          b[i + 1] - b[i + 2] / 2,
          b[i + 2],
          b[i + 2],
        );
      }
    }
    ctx.globalAlpha = 1;
  };

  const setText = (head: number, sub: number) => {
    if (headRef.current) {
      headRef.current.style.transition = "none";
      headRef.current.style.opacity = String(head);
    }
    if (subRef.current) {
      subRef.current.style.transition = "none";
      subRef.current.style.opacity = String(sub);
    }
  };

  const apply = (p: number) => {
    progress.current = p;
    controls.current.tod = 1;
    const el = cover.current;
    if (reduced) {
      controls.current.exposure = 1;
      if (el) el.style.opacity = String(1 - p);
      setText(p, p);
      return;
    }
    controls.current.exposure = 0.45 + 0.55 * smooth(0.58, 0.95, p);
    if (el) el.style.opacity = String(1 - smooth(0.6, 0.95, p));
    setText(smooth(0.78, 0.9, p), smooth(0.9, 1, p));
    draw(p);
  };

  useEffect(() => {
    if (reduced) return;
    const cv = canvas.current;
    const head = headRef.current;
    if (!cv || !head) return;
    let dead = false;
    const build = async () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.floor(w * dpr);
      cv.height = Math.floor(h * dpr);
      const parts = await sample(head, w, h, w < 640 ? 3200 : 6000);
      if (dead) return;
      state.current = { parts, w, h, dpr };
      draw(progress.current);
    };
    build();
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  useLoaderClock({
    ready,
    duration: 3400,
    holdAt: 0.55,
    frozen,
    reduced,
    onDone,
    onProgress: apply,
  });

  return (
    <>
      <div
        ref={cover}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(110% 90% at 50% 46%, #2b2019 0%, #14110e 65%, #0d0b09 100%)",
        }}
      />
      <canvas
        ref={canvas}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
    </>
  );
}
