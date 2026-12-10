"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { resumes } from "@/content/resumes";

const EASE = "ease-[cubic-bezier(0.19,1,0.22,1)]";
const links = [
  { id: "education", label: "Education" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
];

const btn = `group inline-flex h-10 items-center gap-2 rounded-[2px] border border-[rgba(250,249,245,0.35)] bg-[rgba(14,11,9,0.55)] px-4 text-[14px] font-normal text-[#faf9f5] backdrop-blur-md transition-[background-color,color,border-color] duration-[350ms] ${EASE} hover:bg-[#faf9f5] hover:text-[#14110e]`;

/** Fades/slides one nav item in, staggered by index. */
function Item({
  i,
  on,
  children,
}: {
  i: number;
  on: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`transition-[opacity,transform] duration-[700ms] ${EASE}`}
      style={{
        opacity: on ? 1 : 0,
        transform: on ? "none" : "translateY(-8px)",
        transitionDelay: `${i * 60}ms`,
      }}
    >
      {children}
    </div>
  );
}

export function LabNav({
  visible,
  hideWord,
  wordRef,
  scrollRef,
}: {
  visible: boolean;
  hideWord: boolean;
  wordRef: RefObject<HTMLSpanElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const resume = resumes[0];

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const on = () => setScrolled(el.scrollTop > 80);
    on();
    el.addEventListener("scroll", on, { passive: true });
    return () => el.removeEventListener("scroll", on);
  }, [scrollRef]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!open || !el) return;
    const prev = el.style.overflowY;
    el.style.overflowY = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", key);
    return () => {
      el.style.overflowY = prev;
      window.removeEventListener("keydown", key);
    };
  }, [open, scrollRef]);

  const [hot, setHot] = useState<number | null>(null);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-[110]">
        <div
          className={`pointer-events-none absolute inset-0 border-b border-white/10 bg-[rgba(20,17,14,0.62)] backdrop-blur-xl transition-opacity duration-500 ${EASE} ${scrolled ? "opacity-100" : "opacity-0"}`}
        />
        <div
          className={`relative flex items-center justify-between px-[clamp(20px,3.5vw,48px)] transition-[height] duration-500 ${EASE} ${scrolled ? "h-14" : "h-[84px]"}`}
        >
          <a href="#top" aria-label="Daniel" className="block">
            <span
              ref={wordRef}
              className={`inline-block origin-top-left font-medium leading-[1.05] tracking-[-0.035em] text-[#faf9f5] transition-[font-size] duration-500 ${EASE} ${scrolled ? "text-[20px]" : "text-[26px]"} ${hideWord ? "opacity-0" : ""}`}
            >
              Daniel
            </span>
          </a>
          <Item i={0} on={visible}>
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className={`${btn} w-10 justify-center px-0`}
            >
              <span className="flex w-[16px] shrink-0 flex-col gap-[5px]">
                <span className="h-px w-full bg-current" />
                <span className="h-px w-full bg-current" />
                <span className="h-px w-full bg-current" />
              </span>
            </button>
          </Item>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            key="menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="fixed inset-0 z-[130] bg-[#0d0b09]/95 backdrop-blur-2xl"
          >
            <div className="flex h-[84px] items-center justify-between px-[clamp(20px,3.5vw,48px)]">
              <span className="text-[26px] font-medium leading-[1.05] tracking-[-0.035em] text-[#faf9f5]">
                Daniel
              </span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                className={`${btn} w-10 justify-center px-0`}
              >
                <span className="relative block h-[16px] w-[16px]">
                  <span className="absolute left-0 top-1/2 h-px w-full rotate-45 bg-current" />
                  <span className="absolute left-0 top-1/2 h-px w-full -rotate-45 bg-current" />
                </span>
              </button>
            </div>
            <ul className="flex h-[calc(100%-84px)] flex-col justify-center gap-2 px-[clamp(20px,3.5vw,48px)] pb-16">
              {[
                ...links.map((l) => ({ ...l, href: `#${l.id}` })),
                { id: "resume", label: "Resume ↗", href: resume.href },
              ].map((l, i) => (
                <motion.li
                  key={l.id}
                  initial={{ opacity: 0, y: 28 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{
                    delay: 0.12 + i * 0.07,
                    duration: 0.8,
                    ease: [0.19, 1, 0.22, 1],
                  }}
                >
                  <a
                    href={l.href}
                    onClick={() => {
                      setOpen(false);
                      setHot(null);
                    }}
                    onPointerEnter={(e) =>
                      e.pointerType === "mouse" && setHot(i)
                    }
                    onPointerLeave={(e) =>
                      e.pointerType === "mouse" && setHot(null)
                    }
                    onFocus={(e) =>
                      e.currentTarget.matches(":focus-visible") && setHot(i)
                    }
                    onBlur={() => setHot(null)}
                    target={l.id === "resume" ? "_blank" : undefined}
                    rel={l.id === "resume" ? "noreferrer" : undefined}
                    style={{
                      opacity: hot === null || hot === i ? 1 : 0.35,
                      transform: hot === i ? "translateX(6px)" : "none",
                    }}
                    className={`block text-[clamp(2.6rem,9vw,5.5rem)] font-medium leading-[1.08] tracking-[-0.035em] text-[#faf9f5] outline-none transition-[opacity,transform] duration-[350ms] ${EASE}`}
                  >
                    {l.label}
                  </a>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
