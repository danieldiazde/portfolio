"use client";

import { useReducedMotionSafe as useReducedMotion } from "@/components/lab/use-reduced-motion";
import { useLayoutEffect, useRef } from "react";
import type { LoaderProps } from "./types";
import { easeInOut, easeOut, useLoaderClock } from "./use-loader-clock";

/** The desert starts as an out-of-focus warm glow and racks into sharp focus. */
export function FocusPull({
  controls,
  stageRef,
  fadeRef,
  ready,
  frozen,
  onDone,
}: LoaderProps) {
  const reduced = !!useReducedMotion();
  const cover = useRef<HTMLDivElement>(null);

  const apply = (p: number) => {
    const el = stageRef.current;
    const blur = 34 * Math.pow(1 - easeInOut(p), 1.5);
    const scale = 1 + 0.07 * (1 - easeOut(p));
    controls.current.exposure = 0.55 + 0.45 * easeOut(p);
    if (el) {
      el.style.filter = blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : "none";
      el.style.transform =
        scale > 1.0005 ? `scale(${scale.toFixed(4)})` : "none";
    }
  };

  useLayoutEffect(() => {
    controls.current.tod = 1;
    if (fadeRef.current) fadeRef.current.style.opacity = "1";
    apply(reduced ? 1 : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  useLoaderClock({
    ready,
    duration: 2800,
    holdAt: 0.4,
    frozen,
    reduced,
    onDone,
    onProgress: (p) => {
      if (reduced) {
        controls.current.exposure = 0.55 + 0.45 * p;
        if (cover.current) cover.current.style.opacity = String(1 - p);
        return;
      }
      apply(p);
    },
  });

  return (
    <div
      ref={cover}
      className="pointer-events-none absolute inset-0 transition-opacity duration-700"
      style={{
        opacity: ready || frozen !== undefined ? 0 : 1,
        background:
          "radial-gradient(90% 70% at 60% 55%, #c27a45 0%, #5a3320 55%, #1a120d 100%)",
      }}
    />
  );
}
