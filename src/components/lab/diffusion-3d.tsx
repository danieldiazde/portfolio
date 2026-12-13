"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import {
  DiffusionScene,
  DIFFUSION_T,
} from "@/components/capture/diffusion-scene";
import { appliers } from "@/components/capture/loop";

/** Camera azimuth: two turns per 36 s loop, counted from the model's start (as in the bakes). */
export const orbitAt = (modelT: number) =>
  (2 * Math.PI * 2 * modelT) / DIFFUSION_T;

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
}: {
  step: (dt: number) => Frame;
  after: () => void;
  orbit: { current: number };
  fade: { current: number };
}) {
  useFrame((_, dt) => {
    const f = step(Math.min(dt, 0.1));
    orbit.current = orbitAt(f.modelT);
    fade.current = f.fade;
    const t = Math.max(0, f.modelT) % DIFFUSION_T;
    appliers.forEach((fn) => fn(t));
    after(); // paint the overlay now that the camera and particle clock are updated
  });
  return null;
}

export function Diffusion3D({
  step,
  after,
  onReady,
}: {
  step: (dt: number) => Frame;
  after: () => void;
  onReady: () => void;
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
      flat
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      }}
      camera={{ fov: 30, near: 0.1, far: 100, position: [0, 2, 6] }}
      onCreated={() => requestAnimationFrame(() => readyRef.current())}
    >
      <DiffusionScene mobile={portrait} orbit={orbit} fade={fade} />
      <Driver step={step} after={after} orbit={orbit} fade={fade} />
    </Canvas>
  );
}
