"use client";

import { useReducedMotionSafe as useReducedMotion } from "@/components/lab/use-reduced-motion";
import { useLayoutEffect, useRef } from "react";
import type { LoaderProps } from "./types";
import { easeInOut, smooth, useLoaderClock } from "./use-loader-clock";

/** Drives the scene's own time-of-day: the sun rises behind the ridge and the dunes catch fire. */
export function Sunrise({
  controls,
  fadeRef,
  ready,
  frozen,
  onDone,
}: LoaderProps) {
  const reduced = !!useReducedMotion();
  const cover = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    controls.current.tod = reduced ? 1 : 0;
    controls.current.exposure = reduced ? 0.6 : 0.85;
    if (fadeRef.current) fadeRef.current.style.opacity = reduced ? "0" : "0";
  }, [controls, fadeRef, reduced]);

  useLoaderClock({
    ready,
    duration: 3000,
    holdAt: 0.5,
    frozen,
    reduced,
    onDone,
    onProgress: (p) => {
      if (reduced) {
        controls.current.tod = 1;
        controls.current.exposure = 0.6 + 0.4 * p;
        if (fadeRef.current)
          fadeRef.current.style.opacity = String(smooth(0.6, 1, p));
        if (cover.current) cover.current.style.opacity = String(1 - p);
        return;
      }
      controls.current.tod = easeInOut(p);
      controls.current.exposure = 0.85 + 0.15 * smooth(0.45, 1, p);
      if (fadeRef.current)
        fadeRef.current.style.opacity = String(smooth(0.55, 1, p));
    },
  });

  return (
    <div
      ref={cover}
      className="pointer-events-none absolute inset-0 bg-[#08070a] transition-opacity duration-700"
      style={{ opacity: ready || frozen !== undefined ? 0 : 1 }}
    />
  );
}
