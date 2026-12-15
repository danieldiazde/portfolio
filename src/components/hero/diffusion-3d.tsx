"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { DiffusionScene } from "./diffusion-scene";
import { DIFFUSION_T, loopT } from "./diffusion-loop";
import { appliers } from "./loop";

/**
 * Camera azimuth: two turns per loop, counted from the model's start.
 * It runs on with the page's clock, so it never jumps when the loop comes round.
 */
export const orbitAt = (modelT: number, loop = DIFFUSION_T) =>
  (2 * Math.PI * 2 * modelT) / loop;

export type Frame = {
  /** Seconds since the model started generating (negative during the intro). */
  modelT: number;
  /** 3D particle opacity 0..1. */
  fade: number;
};

/**
 * Drives the scene from the stage's clock inside R3F's own frame callback, so the 3D frame,
 * the published particle positions and the 2D intro overlay all come from one time value.
 */
function Driver({
  step,
  after,
  orbit,
  fade,
  rest,
}: {
  step: (dt: number) => Frame;
  after: () => void;
  orbit: { current: number };
  fade: { current: number };
  rest: number;
}) {
  const loop = loopT(rest);
  useFrame((_, dt) => {
    const f = step(Math.min(dt, 0.1));
    orbit.current = orbitAt(f.modelT, loop);
    fade.current = f.fade;
    // With a rest opening every loop, the model's time runs straight on through all of
    // them (the intro before the model starts is the first loop's rest). Without one,
    // the model waits at its start until the intro hands over.
    const t =
      rest > 0
        ? (((f.modelT + rest) % loop) + loop) % loop
        : Math.max(0, f.modelT) % loop;
    appliers.forEach((fn) => fn(t));
    after(); // paint the overlay now that the camera and particle clock are updated
  });
  return null;
}

export function Diffusion3D({
  step,
  after,
  onReady,
  rest = 0,
  frameloop = "always",
}: {
  step: (dt: number) => Frame;
  after: () => void;
  onReady: () => void;
  /** Seconds of pure noise opening every loop (see DiffusionScene). */
  rest?: number;
  /**
   * "never" while nothing of the hero shows (no frames, and its clock stands); "demand"
   * while it holds still (paused, or reduced motion), so frames are drawn only when
   * something changes, such as the window's size.
   */
  frameloop?: "always" | "demand" | "never";
}) {
  const [portrait, setPortrait] = useState<boolean | null>(null);
  const orbit = useRef(0);
  const fade = useRef(0);
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    const mq = window.matchMedia("(max-aspect-ratio: 1/1)");
    const on = () => setPortrait(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  if (portrait === null) return null;
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={frameloop}
      flat
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      }}
      camera={{ fov: 30, near: 0.1, far: 100, position: [0, 2, 6] }}
      onCreated={() => requestAnimationFrame(() => readyRef.current())}
    >
      <DiffusionScene mobile={portrait} orbit={orbit} fade={fade} rest={rest} />
      <Driver step={step} after={after} orbit={orbit} fade={fade} rest={rest} />
    </Canvas>
  );
}
