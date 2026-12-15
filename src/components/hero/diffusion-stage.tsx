"use client";

import { useReducedMotionSafe as useReducedMotion } from "@/components/site/use-reduced-motion";
import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import {
  INTRO,
  MODEL_START,
  paintIntro,
  prepareIntro,
  REFORM,
  type IntroState,
} from "./intro-paint";
import { loopT } from "./diffusion-loop";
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
/**
 * The name comes back at the start of every loop. The model's loop opens with as many
 * seconds of pure noise as the intro runs before the model starts, so one clock, taken
 * modulo NAME_LOOP, times both layers every time round.
 */
const NAME_LOOP = loopT(MODEL_START);

/** Whether this browser can give the 3D layer a WebGL context at all. */
function hasWebGL() {
  try {
    const gl =
      document.createElement("canvas").getContext("webgl2") ??
      document.createElement("canvas").getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/**
 * Keeps a failed 3D layer (no WebGL, a context that cannot be created, a chunk that
 * fails to load) from taking the whole page down with it.
 */
class Guard extends Component<
  { onFail: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The diffusion hero, fully live. One clock drives both layers: the 2D intro (grain that
 * resolves into "Hi, I'm Daniel", then pops into the model's fog) and the 3D model. The
 * name comes back at the start of every loop, re-forming out of the fog.
 * The 2D layer starts at once; the 3D code loads behind it and, once ready, takes over the
 * clock inside its own frame callback so both layers are drawn from the same time value.
 */
export function DiffusionStage({
  paused,
  offscreen = false,
  headRef,
  hiRef,
  wordRef,
}: {
  /** Holds the clock. The parent starts it true for reduced motion. */
  paused: boolean;
  /** The page has slid all the way over the hero: stop drawing it until it shows again. */
  offscreen?: boolean;
  headRef: RefObject<HTMLHeadingElement | null>;
  hiRef: RefObject<HTMLSpanElement | null>;
  wordRef: RefObject<HTMLSpanElement | null>;
}) {
  const reduced = !!useReducedMotion();
  const overlay = useRef<HTMLCanvasElement>(null);
  const st = useRef<IntroState | null>(null);
  const t = useRef(0);
  const ready3d = useRef(false);
  const [shown3d, setShown3d] = useState(false);
  const [mount3d, setMount3d] = useState(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const offRef = useRef(offscreen);
  offRef.current = offscreen;
  /** The 3D layer cannot run here: the intro stops on the finished name instead. */
  const failed = useRef(false);
  const fail = useCallback(() => {
    failed.current = true;
    // if it fails after it was up, the 2D loop takes the clock back
    ready3d.current = false;
  }, []);

  // Reduced motion: the stage starts paused (its Play control still runs it), on the
  // finished name. `reduced` is false on the first render and may flip a moment later,
  // so this also stops an intro that has already started (the clock is moved on to the
  // name).
  useEffect(() => {
    if (!reduced) return;
    if (t.current < HOLD) t.current = HOLD;
    if (!failed.current) setMount3d(true);
  }, [reduced]);

  // fetch and evaluate the 3D code now, before the grain is visible, so it is ready by the
  // hold; without WebGL there is nothing to load
  useEffect(() => {
    if (hasWebGL()) void load3d();
    else fail();
  }, [fail]);

  /** Advance the clock. */
  const advance = useCallback((dt: number) => {
    if (failed.current) {
      // without the model, the finished name stays on screen
      t.current = HOLD;
    } else if (!pausedRef.current) {
      let next = t.current + dt;
      if (!ready3d.current && next > HOLD && t.current <= HOLD) next = HOLD;
      t.current = next;
    }
    const now = t.current;
    if (now >= MOUNT_3D && !failed.current) setMount3d(true);
    return now;
  }, []);

  /** What the overlay shows now, so a frame that has not changed is not drawn again. */
  const drawn = useRef<{ t: number; s: IntroState | null }>({ t: -1, s: null });
  const paint = useCallback(() => {
    const cv = overlay.current;
    const s = st.current;
    if (!cv) return;
    // paused, or held on the name: the canvas already shows this frame
    if (drawn.current.t === t.current && drawn.current.s === s) return;
    drawn.current = { t: t.current, s };
    const ctx = cv.getContext("2d")!;
    const dpr = cv.width / Math.max(1, cv.clientWidth);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    const now = t.current;
    const at = now % NAME_LOOP;
    if (!s || at >= INTRO.hand[1]) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintIntro(ctx, s, at, now >= NAME_LOOP);
  }, []);

  // sample the headline into particles, and again if the layout changes while it matters
  useEffect(() => {
    const cv = overlay.current;
    if (!cv) return;
    let dead = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const prep = async () => {
      if (!headRef.current || !hiRef.current || !wordRef.current) return;
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      const s = await prepareIntro(
        headRef.current,
        hiRef.current,
        wordRef.current,
        w,
        h,
        dpr,
      );
      if (dead) return;
      st.current = s;
      paint(); // the canvas was cleared by the resize: show this moment again at once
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
  }, [headRef, hiRef, wordRef, paint]);

  // until the 3D layer drives the clock, a plain rAF runs the 2D intro on its own
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (ready3d.current || offRef.current) return;
      if (st.current || reduced) advance(dt);
      paint();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [advance, paint, reduced]);

  const step = useCallback(
    (dt: number): Frame => {
      const now = advance(dt);
      const at = now % NAME_LOOP;
      const hq = clamp01(
        (at - INTRO.hand[0]) / (INTRO.hand[1] - INTRO.hand[0]),
      );
      // every time round after the first, the fog gives way to the grains that write the
      // name, and comes back as the name pops into it
      const fade =
        now >= NAME_LOOP && at < INTRO.hand[0]
          ? 1 - smooth(REFORM.fog[0], REFORM.fog[1], at)
          : smooth(0.2, 0.8, hq);
      return { modelT: now - MODEL_START, fade };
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
          <Guard onFail={fail}>
            <Diffusion3D
              step={step}
              after={paint}
              onReady={on3dReady}
              rest={MODEL_START}
              frameloop={offscreen ? "never" : paused ? "demand" : "always"}
            />
          </Guard>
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
