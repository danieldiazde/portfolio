"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent, RefObject } from "react";
import { resumes } from "@/content/resumes";
import { getSocial } from "@/content/socials";

const EASE = "ease-[cubic-bezier(0.19,1,0.22,1)]";
const OPEN_EASE = "ease-[cubic-bezier(0.65,0,0.35,1)]";

const sections = [
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "education", label: "Education" },
];

// Palantir's frosted glass, square: a faint grey tint over a blurred backdrop with a
// soft drop shadow; tinted enough that the white lines keep 3:1 on light sections too
const btn = `group relative inline-flex h-11 items-center gap-2 rounded-none bg-[rgba(70,68,66,0.64)] text-[14px] font-normal text-[#faf9f5] shadow-[0_2px_10px_rgba(0,0,0,0.1)] backdrop-blur-[10px] transition-[background-color] duration-[350ms] ${EASE} hover:bg-[rgba(70,68,66,0.76)]`;
const ITEM = `transition-[opacity,transform] duration-[600ms] ${EASE} motion-reduce:transition-none`;
const label =
  "text-[12px] font-medium uppercase leading-[1.05] tracking-[0.03rem] text-[#faf9f5]/60";

export function LabNav({
  wordRef,
  scrollRef,
}: {
  wordRef: RefObject<HTMLSpanElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
}) {
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  openRef.current = open;
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const [settled, setSettled] = useState(false);
  const hoverOpenedAt = useRef(0);
  const closeTimer = useRef(0);
  const resume = resumes[0];
  const email = getSocial("Email");
  const github = getSocial("GitHub");
  const linkedin = getSocial("LinkedIn");
  const address = email?.href.replace(/^mailto:/, "");

  // Close, and if focus sat inside the (about to be inert) panel hand it back to
  // the menu button so it never falls to <body>.
  const shut = useCallback(() => {
    if (panelRef.current?.contains(document.activeElement)) {
      btnRef.current?.focus({ preventScroll: true });
    }
    setOpen(false);
  }, []);

  // Escape closes the panel; so does scrolling the page under it, or pressing
  // anywhere outside the header (touch has no mouse-leave).
  useEffect(() => {
    const el = scrollRef.current;
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && shut();
    const scroll = () => shut();
    const down = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) shut();
    };
    window.addEventListener("keydown", key);
    document.addEventListener("pointerdown", down, true);
    el?.addEventListener("scroll", scroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", down, true);
      el?.removeEventListener("scroll", scroll);
    };
  }, [open, scrollRef, shut]);

  // the panel only scrolls once it has finished growing (no scrollbar flash)
  useEffect(() => {
    if (!open) {
      setSettled(false);
      return;
    }
    const t = window.setTimeout(() => setSettled(true), 650);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const canHover = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Hovering the three lines opens the panel; leaving the whole bar closes it
  // after a short grace period, so a mouse can travel down into it.
  const hoverOpen = () => {
    if (!canHover()) return;
    window.clearTimeout(closeTimer.current);
    if (!openRef.current) {
      hoverOpenedAt.current = performance.now();
      setOpen(true);
    }
  };
  const hoverStay = () => window.clearTimeout(closeTimer.current);
  const hoverLeave = () => {
    if (!canHover()) return;
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(shut, 220);
  };
  const toggle = () => {
    // a click right after hover opened it would otherwise close it again
    if (open && performance.now() - hoverOpenedAt.current < 600) return;
    setOpen((o) => !o);
  };
  const close = shut;
  // section links: scroll there and hand focus to the section, not <body>
  const goTo = (id: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById(id);
    if (!target) return close();
    e.preventDefault();
    shut();
    target.scrollIntoView();
    if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
    target.style.outline = "none";
    target.focus({ preventScroll: true });
  };

  // each panel item fades and rises in after the bar has started to open
  const item = (i: number) => ({
    opacity: open ? 1 : 0,
    transform: open ? "none" : "translateY(10px)",
    transitionDelay: open ? `${140 + i * 45}ms` : "0ms",
  });

  const plusLink =
    "group/l flex items-center gap-[10px] text-[clamp(1.25rem,calc(var(--vw)*1.5),1.5rem)] leading-[1.45] tracking-[-0.02em] text-[#faf9f5] outline-none";
  const plus = (
    <span
      aria-hidden
      className="inline-block w-[14px] text-center text-[0.9em] transition-transform duration-300 group-hover/l:rotate-90 group-focus-visible/l:rotate-90"
    >
      +
    </span>
  );

  return (
    <header
      ref={headerRef}
      onMouseEnter={hoverStay}
      onMouseLeave={hoverLeave}
      className="pointer-events-none fixed left-3 right-[calc(12px+var(--sbw))] top-3 z-[110] sm:left-6 sm:right-[calc(24px+var(--sbw))] sm:top-4"
    >
      {/* there from the first frame, like Palantir's: fading it in after the intro
          made a reload mid-page look broken */}
      <div className="pointer-events-auto relative">
        {/* no bar when closed: just the name and the menu button floating over the
            page; opening fades in a dark slab the panel reads cleanly over */}
        <div
          aria-hidden
          className={`absolute inset-0 rounded-[10px] transition-[opacity,box-shadow] duration-500 ${OPEN_EASE} bg-[rgba(20,17,14,0.92)] backdrop-blur-[24px] ${
            open
              ? "opacity-100 shadow-[0_18px_50px_rgba(0,0,0,0.28)]"
              : "opacity-0"
          }`}
        />

        <div className="relative flex h-[58px] items-center justify-end pl-5 pr-3 sm:h-[70px] sm:pl-7 sm:pr-6">
          {/* the hero writes the name itself, so the bar carries only the menu */}
          <span ref={wordRef} aria-hidden className="absolute" />
          <div className="flex items-center">
            <button
              ref={btnRef}
              type="button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="lab-menu-panel"
              onMouseEnter={hoverOpen}
              onClick={toggle}
              className={`${btn} w-11 justify-center`}
            >
              {/* three lines fold into a cross */}
              <span className="relative block h-[11px] w-[16px] shrink-0">
                <span
                  className={`absolute left-0 h-px w-full bg-current transition-transform duration-300 ${OPEN_EASE}`}
                  style={{
                    top: 0,
                    transform: open ? "translateY(5px) rotate(45deg)" : "none",
                  }}
                />
                <span
                  className="absolute left-0 top-[5px] h-px w-full bg-current transition-opacity duration-200"
                  style={{ opacity: open ? 0 : 1 }}
                />
                <span
                  className={`absolute left-0 h-px w-full bg-current transition-transform duration-300 ${OPEN_EASE}`}
                  style={{
                    top: 10,
                    transform: open
                      ? "translateY(-5px) rotate(-45deg)"
                      : "none",
                  }}
                />
              </span>
            </button>
          </div>
        </div>

        {/* the bar grows downward into the panel (0fr → 1fr keeps it to its content) */}
        <div
          id="lab-menu-panel"
          ref={panelRef}
          className={`relative grid transition-[grid-template-rows] duration-[600ms] ${OPEN_EASE} motion-reduce:transition-none`}
          style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
          inert={!open}
        >
          <div
            className={`min-h-0 max-h-[calc(100svh-5.5rem)] overscroll-contain sm:max-h-[calc(100svh-6.5rem)] ${
              settled ? "overflow-y-auto" : "overflow-hidden"
            }`}
          >
            <div className="grid gap-y-10 px-5 pb-9 pt-8 sm:px-7 md:grid-cols-12 md:gap-x-6 md:pb-12 md:pt-[4.5rem]">
              <div className="flex flex-col gap-10 md:col-span-6 md:justify-between">
                <div className={ITEM} style={item(0)}>
                  <p className={label}>Daniel Diaz de Leon</p>
                  <p className="mt-6 max-w-[30rem] text-[17px] leading-[1.3] tracking-[-0.01em] text-[#faf9f5]">
                    Data Science and Mathematics Engineering student at
                    Tecnológico de Monterrey, passionate about education,
                    technology and innovation.
                  </p>
                </div>
                <div
                  className={`flex flex-wrap gap-x-20 gap-y-8 ${ITEM}`}
                  style={item(1)}
                >
                  {email && (
                    <div>
                      <p className={label}>Contact</p>
                      <a
                        href={email.href}
                        className="mt-4 block text-[clamp(1.125rem,calc(var(--vw)*1.4),1.375rem)] tracking-[-0.02em] text-[#faf9f5] underline-offset-4 hover:underline"
                      >
                        {address}
                      </a>
                    </div>
                  )}
                  <div>
                    <p className={label}>Social</p>
                    <div className="mt-4 flex gap-6 text-[clamp(1.125rem,calc(var(--vw)*1.4),1.375rem)] font-medium tracking-[-0.01em] text-[#faf9f5]">
                      {linkedin && (
                        <a
                          href={linkedin.href}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="LinkedIn"
                          className="transition-opacity hover:opacity-60"
                        >
                          LI
                        </a>
                      )}
                      {github && (
                        <a
                          href={github.href}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="GitHub"
                          className="transition-opacity hover:opacity-60"
                        >
                          GH
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <nav
                className={`md:col-span-3 ${ITEM}`}
                aria-label="Sections"
                style={item(2)}
              >
                <p className={label}>Sections</p>
                <ul className="mt-6">
                  {sections.map((s) => (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        onClick={goTo(s.id)}
                        className={plusLink}
                      >
                        {plus}
                        {s.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className={`md:col-span-3 ${ITEM}`} style={item(3)}>
                <p className={label}>Resume</p>
                <ul className="mt-6">
                  <li>
                    <a
                      href={resume.href}
                      target="_blank"
                      rel="noreferrer"
                      onClick={close}
                      className={plusLink}
                    >
                      {plus}
                      CV ↗
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
