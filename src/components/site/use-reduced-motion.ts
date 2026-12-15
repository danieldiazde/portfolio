"use client";

import { useEffect, useState } from "react";

/**
 * Whether the visitor prefers reduced motion, safe for hydration.
 *
 * framer-motion's `useReducedMotion` reads the media query during the first client
 * render, so it can disagree with the server (which always assumes motion) and React
 * throws a hydration mismatch. This starts `false` on both sides and only switches
 * after mount, then follows changes to the setting live.
 */
export function useReducedMotionSafe(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}
