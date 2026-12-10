"use client";

import { motion } from "framer-motion";
import { LabNav } from "./lab-nav";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DesertControls } from "@/components/desert/desert-scene";
import { FocusPull } from "@/components/loaders/focus-pull";
import { SandSunrise } from "@/components/loaders/sand-sunrise";
import { SandToName } from "@/components/loaders/sand-to-name";
import { Sunrise } from "@/components/loaders/sunrise";

const DesertScene = dynamic(
  () => import("@/components/desert/desert-scene").then((m) => m.DesertScene),
  { ssr: false },
);

export type LoaderId = "sand-sunrise" | "sunrise" | "focus" | "sand" | "none";

const FADE = [
  [0, 1],
  [6, 0.92],
  [14, 0.7],
  [24, 0.4],
  [36, 0.16],
  [48, 0.04],
  [58, 0],
]
  .map(([stop, a]) => `rgba(20,17,14,${a}) ${stop}%`)
  .join(", ");

const links: { id: string; label: string }[] = [
  { id: "sand-sunrise", label: "dawn" },
  { id: "sunrise", label: "sunrise" },
  { id: "focus", label: "focus pull" },
  { id: "sand", label: "sand" },
  { id: "none", label: "none" },
];

export function LabStage({
  loader,
  frozen,
  sceneTime,
}: {
  loader?: LoaderId;
  frozen?: number;
  sceneTime?: number;
}) {
  const controls = useRef<DesertControls>({ tod: 1, exposure: 1 });
  const stageRef = useRef<HTMLDivElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const hiRef = useRef<HTMLSpanElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const navWordRef = useRef<HTMLSpanElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);
  const [navIn, setNavIn] = useState(false);
  const [run, setRun] = useState(0);
  const active: LoaderId = loader ?? "sand-sunrise";
  const dawn = active === "sand-sunrise";

  const onReady = useCallback(() => setReady(true), []);
  const onDone = useCallback(() => setDone(true), []);
  const showText = active === "none" ? ready : done;
  const props = {
    controls,
    stageRef,
    fadeRef,
    headRef,
    subRef,
    hiRef,
    dotRef,
    wordRef,
    scrimRef,
    navWordRef,
    setNav: setNavIn,
    ready,
    frozen,
    onDone,
  };

  // Dawn drives every text/nav opacity itself so the hand-off lands pixel-exact.
  useEffect(() => {
    if (dawn || active === "sand" || !showText) return;
    setNavIn(true);
    const set = (el: HTMLElement | null, delay: number) => {
      if (!el) return;
      el.style.transition = `opacity 1.4s cubic-bezier(0.16,1,0.3,1) ${delay}s`;
      el.style.opacity = "1";
    };
    set(headRef.current, 0);
    set(subRef.current, 0.35);
  }, [showText, active, dawn]);

  useEffect(() => {
    if (active === "sand" && done) setNavIn(true);
  }, [active, done]);

  const replay = () => {
    controls.current = { tod: 1, exposure: 1 };
    setReady(false);
    setDone(false);
    setNavIn(false);
    setRun((r) => r + 1);
  };

  const bg = dawn
    ? `linear-gradient(to top, ${FADE})`
    : `radial-gradient(70% 60% at 18% 24%, rgba(14,10,8,0.5) 0%, rgba(14,10,8,0) 70%), linear-gradient(to top, ${FADE})`;

  return (
    <div key={run}>
      <div
        ref={scrollRef}
        id="lab-scroll"
        className="fixed inset-0 z-[100] touch-pan-y overflow-y-auto overflow-x-hidden scroll-smooth bg-[#14110e] font-[family-name:var(--font-grotesk)]"
      >
        <section id="top" className="relative h-svh overflow-hidden">
          <div
            className="absolute inset-0 transition-opacity duration-[1400ms]"
            style={{ opacity: active === "none" && !ready ? 0 : 1 }}
          >
            <div
              ref={stageRef}
              className="absolute inset-0 will-change-[filter,transform]"
            >
              <DesertScene
                controls={controls}
                onReady={onReady}
                still={frozen !== undefined}
                time={sceneTime}
              />
            </div>
          </div>

          <div
            ref={fadeRef}
            className="pointer-events-none absolute inset-0"
            style={{ background: bg }}
          />
          {dawn && (
            <div
              ref={scrimRef}
              className="pointer-events-none absolute inset-0 opacity-0"
              style={{
                background:
                  "radial-gradient(55% 32% at 50% 47%, rgba(14,9,6,0.32) 0%, rgba(14,9,6,0) 100%)",
              }}
            />
          )}

          {dawn ? (
            <>
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-[4svh]">
                <h1
                  ref={headRef}
                  className="whitespace-nowrap font-[family-name:var(--font-grotesk)] text-center text-[12.4vw] font-medium leading-[1.05] tracking-[-0.035em] text-[#faf9f5] opacity-0 [text-shadow:0_2px_40px_rgba(20,10,5,0.3)] sm:text-[clamp(3.5rem,8.6vw,8rem)]"
                >
                  <span ref={hiRef}>Hi, I&rsquo;m </span>
                  <span ref={wordRef} className="inline-block origin-top-left">
                    Daniel
                  </span>
                  <span ref={dotRef}>.</span>
                </h1>
              </div>
              <p
                ref={subRef}
                className="pointer-events-none absolute bottom-[8svh] left-[clamp(20px,3.5vw,48px)] right-6 max-w-[34rem] text-[clamp(1.05rem,1.7vw,1.5rem)] font-medium leading-[1.35] tracking-[-0.015em] text-[#faf9f5]/95 opacity-0 [text-shadow:0_1px_24px_rgba(20,10,5,0.45)]"
              >
                Incoming Software Engineering Intern at Duolingo. Previously
                Product Analyst at Banco Plata.
              </p>
            </>
          ) : (
            <div className="pointer-events-none absolute inset-x-0 top-[22svh] sm:top-[24svh]">
              <div className="mx-auto w-[min(100%-2.5rem,1160px)]">
                <h1
                  ref={headRef}
                  className="whitespace-nowrap font-[family-name:var(--font-grotesk)] text-[11.2vw] font-medium leading-[1.05] tracking-[-0.035em] text-[#faf9f5] opacity-0 [text-shadow:0_2px_40px_rgba(20,10,5,0.3)] sm:text-[clamp(3rem,6.2vw,5.75rem)]"
                >
                  Hi, I&rsquo;m Daniel.
                </h1>
                <p
                  ref={subRef}
                  className="mt-5 max-w-[30rem] text-[clamp(1rem,1.4vw,1.2rem)] leading-[1.5] tracking-[-0.01em] text-[#faf9f5]/85 opacity-0 [text-shadow:0_1px_24px_rgba(20,10,5,0.45)]"
                >
                  Incoming Software Engineering Intern at Duolingo. Previously
                  Product Analyst at Banco Plata.
                </p>
              </div>
            </div>
          )}

          {dawn && <SandSunrise key="ss" {...props} />}
          {active === "sunrise" && <Sunrise key="s" {...props} />}
          {active === "focus" && <FocusPull key="f" {...props} />}
          {active === "sand" && <SandToName key="n" {...props} />}
        </section>

        <div className="bg-[#14110e] text-[#faf9f5]/40">
          {["education", "experience", "projects"].map((id) => (
            <section
              key={id}
              id={id}
              className="flex h-[50svh] items-start px-[clamp(20px,3.5vw,48px)] pt-16"
            >
              <span className="text-[13px] capitalize tracking-wide">{id}</span>
            </section>
          ))}
        </div>
      </div>

      <LabNav
        visible={navIn}
        hideWord={dawn}
        wordRef={navWordRef}
        scrollRef={scrollRef}
      />

      {(active === "none" || done) && frozen === undefined && (
        <motion.nav
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 1 }}
          className="fixed inset-x-0 bottom-3 z-[115] flex justify-center gap-4 text-[10px] tracking-wide text-[#8a817a]"
        >
          {links.map((l) => (
            <Link
              key={l.id}
              href={`/lab?l=${l.id}`}
              className="transition-colors hover:text-[#cfc6bd]"
            >
              {l.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={replay}
            className="transition-colors hover:text-[#cfc6bd]"
          >
            replay
          </button>
        </motion.nav>
      )}
    </div>
  );
}
