"use client";

import { useReducedMotionSafe as useReducedMotion } from "@/components/lab/use-reduced-motion";
import { useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import type { DesertControls } from "@/components/loaders/types";

export type HeroId = "desert" | "loss" | "sketch";

const BASE = "/videos/hero";

/** Sun position in the baked footage (fraction of width/height), used for the intro glow. */
const SUN: Record<HeroId, { d: [number, number]; m: [number, number] }> = {
  desert: { d: [0.8, 0.245], m: [0.71, 0.415] },
  loss: { d: [0.79, 0.095], m: [0.67, 0.19] },
  sketch: { d: [0.89, 0.14], m: [0.62, 0.5] },
};

const ease = (x: number) => x * x * (3 - 2 * x);
const smooth = (a: number, b: number, x: number) =>
  ease(Math.min(1, Math.max(0, (x - a) / (b - a))));

/**
 * A baked looping scene played as a plain <video>. The intro "sunrise" is a
 * CSS-only treatment: the footage starts dark and desaturated under a warm veil
 * and eases to normal while a soft sun glow rises over the footage's own sun.
 */
export function HeroVideo({
  hero,
  controls,
  paused,
  onReady,
  still,
  time,
}: {
  hero: HeroId;
  controls: MutableRefObject<DesertControls>;
  paused: boolean;
  onReady: () => void;
  still?: boolean;
  time?: number;
}) {
  const reduced = !!useReducedMotion();
  const [portrait, setPortrait] = useState<boolean | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const readyRef = useRef(onReady);
  readyRef.current = onReady;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const mq = window.matchMedia("(max-aspect-ratio: 1/1)");
    const on = () => setPortrait(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const variant = portrait ? "mobile" : "desktop";
  const base = `${BASE}/${hero}-${variant}`;
  const poster = `${base}-poster.jpg`;

  // intro treatment, driven by the loader's time-of-day
  useEffect(() => {
    let raf = 0;
    const set = (
      el: HTMLElement | null,
      prop: "filter" | "opacity" | "transform",
      v: string,
    ) => {
      if (el && el.style[prop] !== v) el.style[prop] = v;
    };
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const c = controls.current;
      const k = ease(Math.min(1, Math.max(0, c.tod)));
      set(
        video.current,
        "filter",
        k >= 0.999 && c.exposure >= 0.999
          ? ""
          : `brightness(${(0.25 + 0.75 * k) * Math.min(1, c.exposure + 0.1)}) saturate(${0.6 + 0.4 * k})`,
      );
      set(veil.current, "opacity", String(0.5 * (1 - k)));
      const g = smooth(0.12, 0.6, c.tod) * (1 - smooth(0.72, 1, c.tod));
      set(glow.current, "opacity", String(g));
      set(
        glow.current,
        "transform",
        `translateY(${(1 - smooth(0.1, 0.85, c.tod)) * 16}vh)`,
      );
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [controls]);

  // pause / resume (and stills for the lab's ?p= frames)
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (paused || still) v.pause();
    else void v.play().catch(() => undefined);
  }, [paused, still, portrait]);

  useEffect(() => {
    const t = setTimeout(() => readyRef.current(), 4000); // never block the intro
    return () => clearTimeout(t);
  }, []);

  if (portrait === null)
    return <div className="absolute inset-0 bg-[#2a150c]" />;
  const sun = SUN[hero][portrait ? "m" : "d"];

  return (
    <div
      className="absolute inset-0 overflow-hidden bg-[#2a150c]"
      style={{ containerType: "size" }}
    >
      {reduced ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={poster}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          onLoad={() => readyRef.current()}
        />
      ) : (
        <video
          key={variant + hero}
          ref={video}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ filter: "brightness(0.25) saturate(0.6)" }}
          autoPlay={!still}
          muted
          loop
          playsInline
          preload="auto"
          poster={poster}
          onLoadedData={(e) => {
            const v = e.currentTarget;
            v.muted = true;
            if (still) {
              v.currentTime = time ?? 0;
              v.pause();
            } else if (pausedRef.current) v.pause();
            readyRef.current();
          }}
          onError={() => readyRef.current()}
        >
          <source
            src={`${base}.av1.webm`}
            type='video/webm; codecs="av01.0.05M.08"'
          />
          <source src={`${base}.webm`} type='video/webm; codecs="vp9"' />
          <source src={`${base}.mp4`} type="video/mp4" />
        </video>
      )}
      <div
        ref={veil}
        className="pointer-events-none absolute inset-0"
        style={{ background: "rgb(30,10,5)", opacity: 0.5 }}
      />
      {/* same box as the object-cover footage, so the glow sits on the video's own sun */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2"
        style={{
          width: portrait
            ? "max(100cqw, 100cqh * 9 / 16)"
            : "max(100cqw, 100cqh * 16 / 9)",
          height: portrait
            ? "max(100cqh, 100cqw * 16 / 9)"
            : "max(100cqh, 100cqw * 9 / 16)",
          transform: "translate(-50%, -50%)",
        }}
      >
        <div
          ref={glow}
          className="absolute inset-0 opacity-0 will-change-[opacity,transform]"
          style={{
            background: `radial-gradient(circle at ${sun[0] * 100}% ${sun[1] * 100}%, rgba(255,240,205,0.95) 0%, rgba(255,205,130,0.55) 3.5%, rgba(255,150,80,0.28) 10%, rgba(255,120,60,0.1) 24%, rgba(255,120,60,0) 46%)`,
          }}
        />
      </div>
    </div>
  );
}
