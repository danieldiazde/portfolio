"use client";

import { SiteNav } from "./site-nav";
import { useReducedMotionSafe as useReducedMotion } from "./use-reduced-motion";
import { useEffect, useRef, useState } from "react";
import { DiffusionStage } from "@/components/hero/diffusion-stage";
import { EducationSection } from "./education-section";
import { ProjectsSection } from "./projects-section";
import { ExperienceSection } from "./experience/experience-section";
import { FooterSection } from "./footer-section";

const ctl =
  "flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-[rgba(20,17,14,0.35)] text-[#faf9f5] backdrop-blur-md transition-colors duration-300 hover:bg-[rgba(20,17,14,0.6)]";
/** Same look as the controls, but inert: it only signals that the page scrolls. */
const cue =
  "pointer-events-none flex h-7 w-7 items-center justify-center rounded-full border border-white/20 text-[#faf9f5]/80";

export function HomeStage() {
  const headRef = useRef<HTMLHeadingElement>(null);
  const hiRef = useRef<HTMLSpanElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const edgeRef = useRef<HTMLDivElement>(null);

  // The page scrolls inside #page-scroll, whose scrollbar takes width. Publish the real
  // content width (as --vw, 1% of it) and the scrollbar width (--sbw) so sizes follow
  // the content, not the full window.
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
  // Once the page has slid all the way over the hero, none of it shows: the diffusion
  // hero stops drawing (and its clock stands) until it comes back into view. The edge
  // watched is the hero's bottom, which is where the page's top edge rides.
  const [heroOff, setHeroOff] = useState(false);
  useEffect(() => {
    const el = edgeRef.current;
    const root = scrollRef.current;
    if (!el || !root) return;
    const io = new IntersectionObserver(
      ([e]) =>
        setHeroOff(
          !e.isIntersecting &&
            e.boundingClientRect.top < (e.rootBounds?.top ?? 0),
        ),
      { root, threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // As on Palantir, nothing waits: the nav and the hero's controls are up in the first
  // frame. The hero opens with its name ("Hi, I'm Daniel") forming out of the grain and
  // filling in solid; then it pops a letter at a time, left to right, into the model's
  // fog. The h1 itself stays hidden text.
  const [paused, setPaused] = useState(false);
  // With reduced motion the hero stands still on its name; Play still runs it.
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) setPaused(true);
  }, [reduced]);

  return (
    <div>
      <div
        ref={scrollRef}
        id="page-scroll"
        className="page-scroll fixed inset-0 z-[100] touch-pan-y touch-pinch-zoom overflow-y-auto overflow-x-hidden scroll-smooth bg-[#14110e] font-[family-name:var(--font-grotesk)]"
      >
        {/* The nav lives inside the scroller, pinned to its top, so its right edge is
            the content's right edge (clear of the scrollbar) by layout alone: no
            measured scrollbar width, so nothing can shift once scripts load. */}
        <div className="sticky top-0 z-[110] h-0">
          <SiteNav scrollRef={scrollRef} />
        </div>
        {/* the hero stays put while the page slides up over it */}
        <section id="top" className="sticky top-0 z-0 h-svh overflow-hidden">
          <DiffusionStage
            paused={paused}
            offscreen={heroOff}
            headRef={headRef}
            hiRef={hiRef}
            wordRef={wordRef}
          />

          <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-[4svh]">
            <h1
              ref={headRef}
              className="whitespace-nowrap font-[family-name:var(--font-grotesk)] text-center text-[calc(var(--vw)*12.4)] font-medium leading-[1.05] tracking-[-0.035em] text-[#faf9f5] opacity-0 [text-shadow:0_2px_40px_rgba(20,10,5,0.3)] sm:text-[clamp(3.5rem,calc(var(--vw)*8.6),8rem)]"
            >
              <span ref={hiRef}>Hi, I&rsquo;m </span>
              <span ref={wordRef} className="inline-block origin-top-left">
                Daniel
              </span>
            </h1>
          </div>

          <style>{`@keyframes cue-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}.cue-bob{animation:cue-bob 2.8s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.cue-bob{animation:none}}`}</style>
        </section>

        {/* the hero's controls ride on the top edge of the page coming up */}
        <div ref={edgeRef} className="relative z-10 h-0">
          <div className="absolute inset-x-0 bottom-[88px] flex items-center justify-center sm:bottom-6">
            {/* a scroll cue, not a control */}
            <div aria-hidden className={`${cue} cue-bob`}>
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
              className={`${ctl} absolute right-6`}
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
    </div>
  );
}
