"use client";

import { LabNav } from "./lab-nav";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DesertControls } from "@/components/loaders/types";
import { HeroVideo, type HeroId } from "./hero-video";
import { DiffusionStage } from "./diffusion-stage";
import { EducationSection } from "./education-section";
import { ProjectsSection } from "./projects-section";
import { ExperienceSection } from "./experience/experience-section";
import { FooterSection } from "./footer-section";
import { FocusPull } from "@/components/loaders/focus-pull";
import { SandSunrise } from "@/components/loaders/sand-sunrise";
import { SandToName } from "@/components/loaders/sand-to-name";
import { Sunrise } from "@/components/loaders/sunrise";

export type LabHero = HeroId | "diffusion";

export type LoaderId =
  | "sync"
  | "sand-sunrise"
  | "sunrise"
  | "focus"
  | "sand"
  | "none";

const ctl =
  "flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-[rgba(20,17,14,0.35)] text-[#faf9f5] backdrop-blur-md transition-colors duration-300 hover:bg-[rgba(20,17,14,0.6)]";
/** Same look as the controls, but inert: it only signals that the page scrolls. */
const cue =
  "pointer-events-none flex h-7 w-7 items-center justify-center rounded-full border border-white/20 text-[#faf9f5]/80";

export function LabStage({
  loader,
  hero = "diffusion",
  frozen,
  sceneTime,
}: {
  loader?: LoaderId;
  hero?: LabHero;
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

  // The page scrolls inside #lab-scroll, whose scrollbar takes width. Publish the real
  // content width (as --vw, 1% of it) and the scrollbar width (--sbw) so sizes and the
  // fixed nav line up with the content, not the full window.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const root = document.documentElement.style;
    const measure = () => {
      root.setProperty("--vw", `${el.clientWidth / 100}px`);
      root.setProperty("--sbw", `${el.offsetWidth - el.clientWidth}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.removeProperty("--vw");
      root.removeProperty("--sbw");
    };
  }, []);
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);
  const [navIn, setNavIn] = useState(false);
  const [paused, setPaused] = useState(false);
  const active: LoaderId =
    loader ?? (hero === "diffusion" ? "sync" : "sand-sunrise");
  // both centred-headline intros share the "Hi, I'm / Daniel / ." layout
  const dawn = active === "sand-sunrise" || active === "sync";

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
  }, [showText, active, dawn]);

  useEffect(() => {
    if (active === "sand" && done) setNavIn(true);
  }, [active, done]);

  const bg = dawn
    ? "none"
    : "radial-gradient(70% 60% at 18% 24%, rgba(14,10,8,0.5) 0%, rgba(14,10,8,0) 70%)";

  return (
    <div>
      <div
        ref={scrollRef}
        id="lab-scroll"
        className="lab-scroll fixed inset-0 z-[100] touch-pan-y overflow-y-auto overflow-x-hidden scroll-smooth bg-[#14110e] font-[family-name:var(--font-grotesk)]"
      >
        {/* the hero stays put while the page slides up over it */}
        <section id="top" className="sticky top-0 z-0 h-svh overflow-hidden">
          <div
            className="absolute inset-0 transition-opacity duration-[1400ms]"
            style={{ opacity: active === "none" && !ready ? 0 : 1 }}
          >
            <div
              ref={stageRef}
              className="absolute inset-0 will-change-[filter,transform]"
            >
              {hero === "diffusion" ? (
                <DiffusionStage
                  intro={active === "sync"}
                  paused={paused}
                  onReady={onReady}
                  headRef={headRef}
                  hiRef={hiRef}
                  wordRef={wordRef}
                  dotRef={dotRef}
                  setNav={setNavIn}
                  onDone={onDone}
                />
              ) : (
                <HeroVideo
                  hero={hero}
                  controls={controls}
                  onReady={onReady}
                  still={frozen !== undefined}
                  time={sceneTime}
                  paused={paused}
                />
              )}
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
                  className="whitespace-nowrap font-[family-name:var(--font-grotesk)] text-center text-[calc(var(--vw)*12.4)] font-medium leading-[1.05] tracking-[-0.035em] text-[#faf9f5] opacity-0 [text-shadow:0_2px_40px_rgba(20,10,5,0.3)] sm:text-[clamp(3.5rem,calc(var(--vw)*8.6),8rem)]"
                >
                  <span ref={hiRef}>Hi, I&rsquo;m </span>
                  <span ref={wordRef} className="inline-block origin-top-left">
                    Daniel
                  </span>
                  <span ref={dotRef}>.</span>
                </h1>
              </div>
            </>
          ) : (
            <div className="pointer-events-none absolute inset-x-0 top-[22svh] sm:top-[24svh]">
              <div className="mx-auto w-[min(100%-2.5rem,1160px)]">
                <h1
                  ref={headRef}
                  className="whitespace-nowrap font-[family-name:var(--font-grotesk)] text-[calc(var(--vw)*11.2)] font-medium leading-[1.05] tracking-[-0.035em] text-[#faf9f5] opacity-0 [text-shadow:0_2px_40px_rgba(20,10,5,0.3)] sm:text-[clamp(3rem,calc(var(--vw)*6.2),5.75rem)]"
                >
                  Hi, I&rsquo;m Daniel.
                </h1>
              </div>
            </div>
          )}

          <style>{`@keyframes lab-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}.lab-bob{animation:lab-bob 2.8s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.lab-bob{animation:none}}`}</style>

          {active === "sand-sunrise" && <SandSunrise key="ss" {...props} />}
          {active === "sunrise" && <Sunrise key="s" {...props} />}
          {active === "focus" && <FocusPull key="f" {...props} />}
          {active === "sand" && <SandToName key="n" {...props} />}
        </section>

        {/* the hero's controls ride on the top edge of the page coming up */}
        <div className="relative z-10 h-0">
          <div
            className="absolute inset-x-0 bottom-5 flex items-center justify-center transition-[opacity,transform] duration-[900ms] ease-[cubic-bezier(0.65,0,0.35,1)] sm:bottom-6"
            style={{
              opacity: navIn ? 1 : 0,
              transform: navIn ? "none" : "translateY(8px)",
              pointerEvents: navIn ? "auto" : "none",
            }}
          >
            {/* a scroll cue, not a control */}
            <div aria-hidden className={`${cue} lab-bob`}>
              <svg
                width="12"
                height="12"
                viewBox="0 0 14 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M7 2v9.5M3 8l4 4 4-4" />
              </svg>
            </div>
            <button
              type="button"
              aria-label={paused ? "Play animation" : "Pause animation"}
              aria-pressed={paused}
              onClick={() => setPaused((v) => !v)}
              className={`${ctl} absolute right-5 sm:right-6`}
            >
              {paused ? (
                <svg
                  width="9"
                  height="9"
                  viewBox="0 0 12 12"
                  fill="currentColor"
                  aria-hidden
                >
                  <path d="M3 1.8v8.4L10 6z" />
                </svg>
              ) : (
                <svg
                  width="9"
                  height="9"
                  viewBox="0 0 12 12"
                  fill="currentColor"
                  aria-hidden
                >
                  <rect x="2.6" y="2" width="2.2" height="8" />
                  <rect x="7.2" y="2" width="2.2" height="8" />
                </svg>
              )}
            </button>
          </div>
        </div>
        <div className="relative z-10 text-[#14110e]">
          <ExperienceSection />
          <ProjectsSection />
          <EducationSection />
          <FooterSection />
        </div>
      </div>

      <LabNav wordRef={navWordRef} scrollRef={scrollRef} />

    </div>
  );
}
