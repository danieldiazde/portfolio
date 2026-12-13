"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { MutableRefObject, RefObject } from "react";
import {
  DesertGround,
  makeDesertUniforms,
} from "@/components/desert/desert-scene";
import { DiffusionScene, DIFFUSION_T } from "./diffusion-scene";
import type { ProjectFigure } from "./diffusion-shapes";
import {
  INTRO,
  MODEL_START,
  paintIntro,
  prepareIntro,
  type IntroState,
} from "./intro-paint";
import { appliers } from "./loop";
import { LossScene } from "./loss-scene";
import { SketchScene } from "./sketch-scene";

export type SceneId = "desert" | "loss" | "sketch" | "diffusion" | "intro";

declare global {
  interface Window {
    __frameReady?: boolean;
    __sceneReady?: boolean;
    __renderAt?: (t: number) => boolean;
    __grab?: (w: number, h: number, q: number) => string;
    __meta?: unknown;
  }
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * Renders the hero intro at intro time t: the 3D model (held in pure noise until MODEL_START,
 * camera already orbiting) with the 2D "Hi, I'm Daniel." intro painted over it.
 */
function IntroRig({
  orbit,
  fade,
  overlay,
  head,
  hi,
  word,
  dot,
  ss,
}: {
  orbit: MutableRefObject<number>;
  fade: MutableRefObject<number>;
  overlay: RefObject<HTMLCanvasElement | null>;
  head: RefObject<HTMLHeadingElement | null>;
  hi: RefObject<HTMLSpanElement | null>;
  word: RefObject<HTMLSpanElement | null>;
  dot: RefObject<HTMLSpanElement | null>;
  ss: number;
}) {
  const { gl, scene, camera, size } = useThree();
  useEffect(() => {
    let st: IntroState | null = null;
    let dead = false;
    const cv = overlay.current!;
    cv.width = Math.round(size.width * ss);
    cv.height = Math.round(size.height * ss);
    const render = (t: number) => {
      window.__frameReady = false;
      const t3 = t - MODEL_START;
      // two revolutions per 36 s loop, continued backwards through the intro
      orbit.current = (2 * Math.PI * 2 * t3) / DIFFUSION_T;
      const hq = clamp01((t - INTRO.hand[0]) / (INTRO.hand[1] - INTRO.hand[0]));
      fade.current = smooth(0.2, 0.8, hq);
      appliers.forEach((f) => f(Math.max(0, t3)));
      gl.render(scene, camera);
      const ctx = cv.getContext("2d")!;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(ss, 0, 0, ss, 0, 0);
      if (st) paintIntro(ctx, st, t);
      window.__frameReady = true;
      return true;
    };
    window.__renderAt = render;
    window.__grab = (w, h, q) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d")!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(gl.domElement, 0, 0, w, h);
      ctx.drawImage(cv, 0, 0, w, h);
      return c.toDataURL("image/jpeg", q);
    };
    (async () => {
      const s = await prepareIntro(
        head.current!,
        hi.current!,
        word.current!,
        dot.current!,
        size.width,
        size.height,
        ss,
      );
      if (dead) return;
      st = s;
      window.__meta = { viewport: [size.width, size.height], word: s.word };
      window.__sceneReady = true;
    })();
    return () => {
      dead = true;
      window.__renderAt = undefined;
      window.__grab = undefined;
    };
  }, [gl, scene, camera, size, orbit, fade, overlay, head, hi, word, dot, ss]);
  return null;
}

function Rig({ t0, play }: { t0?: number; play?: number }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const render = (t: number) => {
      window.__frameReady = false;
      appliers.forEach((f) => f(t));
      gl.render(scene, camera);
      window.__frameReady = true;
      return true;
    };
    window.__renderAt = render;
    window.__grab = (w, h, q) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d")!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(gl.domElement, 0, 0, w, h);
      return c.toDataURL("image/jpeg", q);
    };
    window.__sceneReady = true;
    if (t0 !== undefined) render(t0);
    // live preview: loop the scene in real time instead of waiting for the harness
    let raf = 0;
    if (play) {
      const start = performance.now();
      const tick = () => {
        raf = requestAnimationFrame(tick);
        render((((performance.now() - start) / 1000) % play) + (t0 ?? 0));
      };
      tick();
    }
    return () => {
      cancelAnimationFrame(raf);
      window.__renderAt = undefined;
      window.__grab = undefined;
    };
  }, [gl, scene, camera, t0, play]);
  return null;
}

function Desert({ mobile }: { mobile: boolean }) {
  const [u] = useState(() => makeDesertUniforms());
  return <DesertGround uniforms={u} mobile={mobile} />;
}

/** Deterministic render target for the baked hero videos. */
export function CaptureStage({
  scene,
  t,
  ss = 2,
  play,
  bg = true,
  fig,
}: {
  scene: SceneId;
  /** Diffusion scene: generate this project figure instead of the hero's six. */
  fig?: ProjectFigure;
  t?: number;
  ss?: number;
  play?: boolean;
  /** false: render the diffusion scenes on pure black (the site composites them over its own backdrop). */
  bg?: boolean;
}) {
  const [mobile, setMobile] = useState<boolean | null>(null);
  const orbit = useRef(0);
  const fade = useRef(0);
  const overlay = useRef<HTMLCanvasElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const hi = useRef<HTMLSpanElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    setMobile(window.innerWidth < window.innerHeight);
  }, []);
  if (mobile === null) return null;
  return (
    <div
      style={{ position: "fixed", inset: 0, background: "#000", zIndex: 1000 }}
    >
      <Canvas
        frameloop="never"
        dpr={ss}
        flat
        gl={{
          antialias: true,
          alpha: false,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
        }}
        camera={{ fov: 38, near: 0.3, far: 4000, position: [0, 12.4, 0] }}
      >
        {scene === "desert" && <Desert mobile={mobile} />}
        {scene === "loss" && <LossScene mobile={mobile} />}
        {scene === "sketch" && <SketchScene mobile={mobile} />}
        {scene === "diffusion" && (
          <DiffusionScene mobile={mobile} backdrop={bg} figure={fig} />
        )}
        {scene === "intro" ? (
          <>
            <DiffusionScene
              mobile={mobile}
              orbit={orbit}
              fade={fade}
              backdrop={bg}
            />
            <IntroRig
              orbit={orbit}
              fade={fade}
              overlay={overlay}
              head={head}
              hi={hi}
              word={word}
              dot={dot}
              ss={ss}
            />
          </>
        ) : (
          <Rig
            t0={t}
            play={play ? (scene === "diffusion" ? DIFFUSION_T : 12) : undefined}
          />
        )}
      </Canvas>
      {scene === "intro" && (
        <>
          <canvas
            ref={overlay}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
            }}
          />
          {/* laid out exactly like the site's centred headline, sampled and drawn into the frame */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-[4svh] font-[family-name:var(--font-grotesk)]">
            <h1
              ref={head}
              className="whitespace-nowrap font-[family-name:var(--font-grotesk)] text-center text-[12.4vw] font-medium leading-[1.05] tracking-[-0.035em] text-[#faf9f5] opacity-0 sm:text-[clamp(3.5rem,8.6vw,8rem)]"
            >
              <span ref={hi}>Hi, I&rsquo;m </span>
              <span ref={word} className="inline-block">
                Daniel
              </span>
              <span ref={dot}>.</span>
            </h1>
          </div>
        </>
      )}
    </div>
  );
}
