"use client";

import { useReducedMotionSafe as useReducedMotion } from "@/components/lab/use-reduced-motion";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import {
  INTRO,
  MODEL_START,
  paintIntro,
  prepareIntro,
  type IntroState,
} from "@/components/capture/intro-paint";
import type { Frame } from "./diffusion-3d";

const load3d = () => import("./diffusion-3d");
const Diffusion3D = dynamic(() => load3d().then((m) => m.Diffusion3D), {
  ssr: false,
});

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** If the 3D model isn't ready yet, the intro waits here: the finished name, on screen. */
const HOLD = INTRO.hand[0] - 0.02;
/**
 * Building the 3D scene (six figures of ~50k particles, shader compile) blocks the main
 * thread for a moment, so it starts only once the name is fully formed and still: a hitch
 * there is invisible, and the clock holds at HOLD until the scene is up.
 */
const MOUNT_3D = INTRO.cross[1];
/** Where a visit without the intro starts: a figure already generated. */
const SKIP_T = MODEL_START + 3.6;

/**
 * The diffusion hero, fully live. One clock drives both layers: the 2D intro (grain that
 * resolves into "Hi, I'm Daniel.", then flies onto the model's particles) and the 3D model.
 * The 2D layer starts at once; the 3D code loads behind it and, once ready, takes over the
 * clock inside its own frame callback so both layers are drawn from the same time value.
 */
export function DiffusionStage({
  intro,
  paused,
  onReady,
  headRef,
  hiRef,
  wordRef,
  dotRef,
  setNav,
  onDone,
}: {
  intro: boolean;
  paused: boolean;
  onReady: () => void;
  headRef: RefObject<HTMLHeadingElement | null>;
  hiRef: RefObject<HTMLSpanElement | null>;
  wordRef: RefObject<HTMLSpanElement | null>;
  dotRef: RefObject<HTMLSpanElement | null>;
  setNav: (on: boolean) => void;
  onDone: () => void;
}) {
  const reduced = !!useReducedMotion();
  const overlay = useRef<HTMLCanvasElement>(null);
  const st = useRef<IntroState | null>(null);
  const t = useRef(intro ? 0 : SKIP_T);
  const ready3d = useRef(false);
  const [shown3d, setShown3d] = useState(false);
  const [mount3d, setMount3d] = useState(!intro);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const flags = useRef({ nav: false, done: false });
  const cb = useRef({ setNav, onDone, onReady });
  cb.current = { setNav, onDone, onReady };

  // Reduced motion: no intro. Jump to the settled figure and fire every signal at once.
  // `reduced` is false on the first render and may flip a moment later, so this also
  // cancels an intro that has already started (the clock is simply moved past it).
  useEffect(() => {
    if (!reduced) return;
    if (t.current < SKIP_T) t.current = SKIP_T;
    setMount3d(true);
    if (!flags.current.nav) {
      flags.current.nav = true;
      cb.current.setNav(true);
    }
    if (!flags.current.done) {
      flags.current.done = true;
      cb.current.onDone();
    }
  }, [reduced]);

  // fetch and evaluate the 3D code now, before the grain is visible, so it is ready by the hold
  useEffect(() => {
    void load3d();
  }, []);

  /** Advance the clock and fire the page's signals. */
  const advance = useCallback(
    (dt: number) => {
      if (!pausedRef.current && !(reduced && t.current >= SKIP_T)) {
        let next = t.current + dt;
        if (!ready3d.current && next > HOLD && t.current <= HOLD) next = HOLD;
        t.current = next;
      }
      const now = t.current;
      if (now >= MOUNT_3D) setMount3d(true);
      if (!flags.current.nav && now >= INTRO.hand[0]) {
        flags.current.nav = true;
        cb.current.setNav(true);
      }
      if (!flags.current.done && now >= INTRO.hand[1]) {
        flags.current.done = true;
        cb.current.onDone();
      }
      return now;
    },
    [reduced],
  );

  const paint = useCallback(() => {
    const cv = overlay.current;
    const s = st.current;
    if (!cv) return;
    const ctx = cv.getContext("2d")!;
    const dpr = cv.width / Math.max(1, cv.clientWidth);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!s || t.current >= INTRO.hand[1]) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintIntro(ctx, s, t.current);
  }, []);

  // sample the headline into particles (and again if the layout changes during the intro)
  useEffect(() => {
    const cv = overlay.current;
    if (!cv) return;
    let dead = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const prep = async () => {
      if (
        !headRef.current ||
        !hiRef.current ||
        !wordRef.current ||
        !dotRef.current
      )
        return;
      if (t.current >= INTRO.hand[0]) return; // past the point where the layout matters
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      const s = await prepareIntro(
        headRef.current,
        hiRef.current,
        wordRef.current,
        dotRef.current,
        w,
        h,
        dpr,
      );
      if (!dead) st.current = s;
    };
    void prep();
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => void prep(), 150);
    });
    ro.observe(cv);
    return () => {
      dead = true;
      clearTimeout(timer);
      ro.disconnect();
    };
  }, [headRef, hiRef, wordRef, dotRef]);

  // until the 3D layer drives the clock, a plain rAF runs the 2D intro on its own
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (ready3d.current) return;
      if (st.current || !intro || reduced) advance(dt);
      paint();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [advance, paint, intro, reduced]);

  useEffect(() => {
    const id = setTimeout(() => cb.current.onReady(), 0);
    return () => clearTimeout(id);
  }, []);

  const step = useCallback(
    (dt: number): Frame => {
      const now = advance(dt);
      const hq = clamp01(
        (now - INTRO.hand[0]) / (INTRO.hand[1] - INTRO.hand[0]),
      );
      return { modelT: now - MODEL_START, fade: smooth(0.2, 0.8, hq) };
    },
    [advance],
  );
  const on3dReady = useCallback(() => {
    ready3d.current = true;
    setShown3d(true);
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#030305]">
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{ opacity: shown3d ? 1 : 0 }}
      >
        {mount3d && (
          <Diffusion3D step={step} after={paint} onReady={on3dReady} />
        )}
      </div>
      <canvas
        ref={overlay}
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{ mixBlendMode: "screen" }}
      />
    </div>
  );
}
