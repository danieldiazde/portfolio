"use client";

import { useReducedMotionSafe as useReducedMotion } from "@/components/site/use-reduced-motion";
import { useEffect, useRef } from "react";

/** The diffusion model's grain: white with the hero's lavender and cyan tints. */
const COLORS: [number, number, number][] = [
  [255, 255, 255],
  [214, 206, 255],
  [176, 188, 255],
  [200, 170, 255],
  [170, 228, 255],
];
const RAYS = 420;
/** CSS px between grains along a ray. */
const STEP = 2.6;
/** Cursor influence: radius in CSS px, and how far a ray bends at most. */
const REACH = 230;
const PUSH = 90;
/** Seconds for the burst to resolve out of noise when it first comes into view. */
const FORM = 2.6;
/**
 * Touch screens have no cursor to bend the rays, so a slow wind sways them instead:
 * without it the burst forms and then stands still, which reads as stuck. How far the
 * longest ray's tip travels, in CSS px.
 */
const SWAY = 10;

const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * A burst of rays fanning up from the bottom centre, each drawn in diffusion grain,
 * that resolve out of noise once the burst's base scrolls into view, and bend away from
 * the cursor (on touch screens, sway in a slow wind). Drawn on a canvas; it runs only
 * while the footer is on screen.
 */
export function FooterNoise() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = !!useReducedMotion();

  useEffect(() => {
    const cv = ref.current;
    const host = cv?.parentElement;
    const ctx = cv?.getContext("2d");
    if (!cv || !host || !ctx) return;

    let w = 0;
    let h = 0;
    let scale = 1;
    let img: ImageData | null = null;
    // per ray: direction, length, bend (spring state), colour, brightness, end node
    const ang = new Float32Array(RAYS);
    const dx = new Float32Array(RAYS);
    const dy = new Float32Array(RAYS);
    const len = new Float32Array(RAYS);
    const bx = new Float32Array(RAYS);
    const by = new Float32Array(RAYS);
    const vbx = new Float32Array(RAYS);
    const vby = new Float32Array(RAYS);
    const tip = new Uint8Array(RAYS);
    const rc = new Uint8Array(RAYS);
    const rb = new Float32Array(RAYS);
    // per grain: its ray, place along it, the noise it starts from, jitter phase and speed
    let n = 0;
    let ray = new Uint16Array(0);
    let u = new Float32Array(0);
    let nx = new Float32Array(0);
    let ny = new Float32Array(0);
    let ph = new Float32Array(0);
    let sp = new Float32Array(0);
    let ox = 0;
    let oy = 0;
    let reach = 0;

    const seed = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = cv.clientWidth;
      h = cv.clientHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      scale = dpr;
      img = ctx.createImageData(cv.width, cv.height);
      ox = w / 2;
      oy = h + 8;
      reach = Math.min(h * 0.78, w * 0.42);
      let total = 0;
      for (let i = 0; i < RAYS; i++) {
        // a fan from just above horizontal on each side, tallest in the middle
        const a = Math.PI * (0.06 + 0.88 * Math.random());
        ang[i] = a;
        dx[i] = Math.cos(a);
        dy[i] = -Math.sin(a);
        len[i] =
          reach *
          (0.35 + 0.65 * Math.random() ** 0.7) *
          (0.55 + 0.45 * Math.sin(a));
        tip[i] = Math.random() < 0.38 ? 1 : 0;
        rc[i] =
          Math.random() < 0.5
            ? 0
            : 1 + Math.floor(Math.random() * (COLORS.length - 1));
        rb[i] = 0.35 + 0.65 * Math.random();
        bx[i] = by[i] = vbx[i] = vby[i] = 0;
        total += Math.ceil(len[i] / STEP);
      }
      n = total;
      ray = new Uint16Array(n);
      u = new Float32Array(n);
      nx = new Float32Array(n);
      ny = new Float32Array(n);
      ph = new Float32Array(n);
      sp = new Float32Array(n);
      const g = () =>
        (Math.random() + Math.random() + Math.random() - 1.5) * 1.2;
      let k = 0;
      for (let i = 0; i < RAYS; i++) {
        const m = Math.ceil(len[i] / STEP);
        for (let j = 0; j < m; j++, k++) {
          ray[k] = i;
          u[k] = (j + Math.random()) / m;
          // the noise each grain starts from: a Gaussian cloud around the burst
          nx[k] = ox + g() * w * 0.32;
          ny[k] = oy - reach * 0.45 + g() * h * 0.35;
          ph[k] = Math.random() * Math.PI * 2;
          sp[k] = 0.6 + Math.random() * 2.4;
        }
      }
    };

    // cursor, in CSS px relative to the canvas; far away when outside
    let mx = -1e4;
    let my = -1e4;
    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
    };
    const leave = () => {
      mx = my = -1e4;
    };

    const scroller = document.getElementById("page-scroll");
    const touch = window.matchMedia("(hover: none)").matches;
    let t = 0;
    let form = reduced ? 1 : 0;
    // The footer comes into view top first, and the burst grows from its bottom edge:
    // forming as soon as the footer shows would leave little to see by the time the
    // burst itself scrolls up into view. So it holds as noise until its base is in view.
    let started = reduced;
    const draw = (dt: number) => {
      t += dt;
      if (!started) {
        const bottom = scroller?.getBoundingClientRect().bottom ?? innerHeight;
        started = cv.getBoundingClientRect().bottom - reach * 0.6 < bottom;
      }
      if (started) form = Math.min(1, form + dt / FORM);
      if (!img) return;
      const d = img.data;
      d.fill(0);
      const W = img.width;
      const H = img.height;

      // each ray bends away from the cursor at its point nearest the cursor, on a
      // damped spring, so the fan sways and settles rather than snapping
      const px = mx - ox;
      const py = my - oy;
      for (let i = 0; i < RAYS; i++) {
        let tx = 0;
        let ty = 0;
        const along = Math.max(0, Math.min(len[i], px * dx[i] + py * dy[i]));
        const qx = px - dx[i] * along;
        const qy = py - dy[i] * along;
        const dist = Math.hypot(qx, qy);
        if (dist < REACH && dist > 0.01) {
          const f =
            (1 - dist / REACH) ** 1.5 * PUSH * Math.sqrt(along / len[i]);
          tx = (-qx / dist) * f;
          ty = (-qy / dist) * f;
        }
        if (touch) {
          // across the ray, in a wave that rolls over the fan; two speeds, so it
          // never settles into an obvious loop
          const wind =
            ((SWAY * len[i]) / reach) *
            (0.65 * Math.sin(t * 0.9 - ang[i] * 2.4) +
              0.35 * Math.sin(t * 0.53 + ang[i] * 1.7 + 1.3));
          tx -= dy[i] * wind;
          ty += dx[i] * wind;
        }
        vbx[i] += ((tx - bx[i]) * 90 - vbx[i] * 9) * dt;
        vby[i] += ((ty - by[i]) * 90 - vby[i] * 9) * dt;
        bx[i] += vbx[i] * dt;
        by[i] += vby[i] * dt;
      }

      const plot = (
        x: number,
        y: number,
        r: number,
        g: number,
        b: number,
        s: number,
      ) => {
        const cx = (x * scale) | 0;
        const cy = (y * scale) | 0;
        for (let yy = 0; yy < s; yy++) {
          const row = cy + yy;
          if (row < 0 || row >= H) continue;
          for (let xx = 0; xx < s; xx++) {
            const c = cx + xx;
            if (c < 0 || c >= W) continue;
            const o = (row * W + c) * 4;
            // additive (the array clamps), so the root glows where rays crowd
            d[o] += r;
            d[o + 1] += g;
            d[o + 2] += b;
            d[o + 3] = 255;
          }
        }
      };

      for (let k = 0; k < n; k++) {
        const i = ray[k];
        const uu = u[k];
        // reverse diffusion: grains near the root settle first
        const s = smooth(Math.max(0, Math.min(1, form * 1.5 - uu * 0.5)));
        const a = Math.sin(s * Math.PI * 0.5);
        const b = Math.cos(s * Math.PI * 0.5);
        const bend = uu ** 1.6;
        const jit = Math.sin(ph[k] + t * sp[k]) * (0.5 + 2.2 * b);
        const lx = ox + dx[i] * len[i] * uu + bx[i] * bend - dy[i] * jit;
        const ly = oy + dy[i] * len[i] * uu + by[i] * bend + dx[i] * jit;
        const x = a * lx + b * nx[k];
        const y = a * ly + b * ny[k];
        const tw = 0.55 + 0.45 * Math.sin(ph[k] * 3 + t * sp[k] * 0.7);
        const br =
          0.55 * rb[i] * tw * (0.45 + 0.75 * (1 - uu) ** 1.5) * (0.4 + 0.6 * a);
        const [r, g, bl] = COLORS[rc[i]];
        plot(x, y, r * br, g * br, bl * br, 1);
      }
      // a node at the end of some rays, once formed
      if (form > 0.6) {
        const f = smooth((form - 0.6) / 0.4);
        for (let i = 0; i < RAYS; i++) {
          if (!tip[i]) continue;
          const x = ox + dx[i] * len[i] + bx[i];
          const y = oy + dy[i] * len[i] + by[i];
          const br = (0.5 + 0.5 * rb[i]) * f;
          plot(x - 1, y - 1, 235 * br, 232 * br, 255 * br, 3);
        }
      }
      ctx.putImageData(img, 0, 0);
    };

    seed();
    draw(0);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    // coalesce resize ticks into one frame, and only reseed when the size changed
    // (the observer also fires once on observe, right after the seed above)
    let rsz = 0;
    const ro = new ResizeObserver(() => {
      if (rsz) return;
      rsz = requestAnimationFrame(() => {
        rsz = 0;
        if (cv.clientWidth === w && cv.clientHeight === h) return;
        seed();
        draw(0);
      });
    });
    ro.observe(cv);

    let raf = 0;
    let last = 0;
    let on = false;
    const loop = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      draw(dt);
      raf = requestAnimationFrame(loop);
    };
    const io = reduced
      ? null
      : new IntersectionObserver(
          ([e]) => {
            if (e.isIntersecting && !on) {
              on = true;
              last = 0;
              raf = requestAnimationFrame(loop);
            } else if (!e.isIntersecting && on) {
              on = false;
              cancelAnimationFrame(raf);
            }
          },
          { root: document.getElementById("page-scroll") },
        );
    io?.observe(cv);
    return () => {
      io?.disconnect();
      ro.disconnect();
      cancelAnimationFrame(rsz);
      cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, [reduced]);

  return (
    <>
      {/* a soft glow where the rays meet */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_55%_at_50%_100%,rgba(90,80,190,0.28),transparent)]"
      />
      <canvas
        ref={ref}
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full mix-blend-screen"
      />
    </>
  );
}
