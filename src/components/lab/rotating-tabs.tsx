"use client";

import { useReducedMotionSafe as useReducedMotion } from "@/components/lab/use-reduced-motion";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";

export type Tab = { id: string; label: string };

/** Slide duration in ms. */
const SLIDE = 900;
const EASE = "cubic-bezier(0.65,0,0.35,1)";
const CSS = `@keyframes rt-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}.rt-bar{scrollbar-width:none}.rt-bar::-webkit-scrollbar{display:none}.rt-arrow{opacity:0;transform:translate(var(--x,0),calc(-50% + 4px)) scale(.96);transition:opacity .35s cubic-bezier(.22,1,.36,1),transform .35s cubic-bezier(.22,1,.36,1),background-color .2s,color .2s}.rt-l{--x:-10px}.rt-r{--x:10px}#rt-panel[data-show=true] .rt-arrow,.rt-arrow:focus-visible{opacity:1;transform:translate(0,-50%) scale(1)}@media (prefers-reduced-motion:reduce){.rt-arrow,#rt-panel[data-show=true] .rt-arrow,.rt-arrow:focus-visible{transform:translateY(-50%)}}`;

/**
 * One item at a time with a row of tabs; the active tab fills up over `duration` seconds
 * and then the next item takes over. Runs only while on screen and not hovered or focused.
 *
 * The items sit on one endless track, indexed by an unbounded position `pos` (item
 * `pos mod n` is active). Every card in or near view stays mounted, so a slide only
 * moves the track's transform: nothing is built mid-motion, and a click during a
 * slide simply retargets it instead of queueing another.
 */
export function RotatingTabs({
  tabs,
  duration = 11,
  action,
  children,
}: {
  tabs: Tab[];
  duration?: number;
  /** Optional right-aligned slot. */
  action?: ReactNode;
  /**
   * Renders item `index`. `active` is true once it is the settled, centred card and the
   * carousel is on screen (false while sliding), so it can play its own entrance
   * without competing with the slide.
   */
  children: (index: number, active: boolean, centred: boolean) => ReactNode;
}) {
  const n = tabs.length;
  const reduced = !!useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const wrap = (i: number) => ((i % n) + n) % n;

  const [pos, setPos] = useState(0);
  const posRef = useRef(0);
  posRef.current = pos;
  /** The span of positions on the track that must stay rendered during a slide. */
  const [span, setSpan] = useState<[number, number]>([0, 0]);
  const [moving, setMoving] = useState(false);
  const settleTimer = useRef(0);
  const [run, setRun] = useState(0);
  const [inView, setInView] = useState(false);
  const [hold, setHold] = useState(false);
  const [over, setOver] = useState(false);
  /**
   * Set by a tab click, arrow, key or swipe: someone navigating is browsing, not
   * reading, so the hover/focus pause stands down and the new item's fill runs even
   * with the pointer still on the arrow. Re-armed when the pointer re-enters the card
   * or focus moves into its content.
   */
  const [browsing, setBrowsing] = useState(false);
  /** Finger offset while dragging (touch), in px. */
  const [dragX, setDragX] = useState<number | null>(null);
  const drag = useRef<number | null>(null);
  const swiped = useRef(false);
  const active = wrap(pos);

  const moveTo = (to: number, byUser = true) => {
    if (to === pos || n < 2) return;
    if (byUser) setBrowsing(true);
    setSpan(([a, b]) => [Math.min(a, pos, to), Math.max(b, pos, to)]);
    setPos(to);
    setRun((r) => r + 1);
    setMoving(true);
    // transitionend settles it; this is the fallback (e.g. reduced motion, hidden tab)
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(settle, reduced ? 0 : SLIDE + 80);
  };
  const settle = () => {
    window.clearTimeout(settleTimer.current);
    setMoving(false);
    setSpan([posRef.current, posRef.current]);
  };
  /** Go to item `i`, travelling the short way round; ties go in `prefer` direction. */
  const goTo = (i: number, prefer: 1 | -1 = 1) => {
    let d = wrap(i - active);
    if (d === 0) return;
    if (d > n / 2 || (d === n / 2 && prefer < 0)) d -= n;
    moveTo(pos + d);
  };
  const step = (d: 1 | -1) => moveTo(pos + d);

  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      root: document.getElementById("lab-scroll"),
      threshold: 0.35,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // keep the active tab in view in the (mobile) scrolling bar
  useEffect(() => {
    const b = bar.current;
    const t = b?.children[active] as HTMLElement | undefined;
    if (!b || !t) return;
    b.scrollTo({
      left: t.offsetLeft - (b.clientWidth - t.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [active]);

  const onKey = (e: KeyboardEvent) => {
    const k = e.key;
    const to =
      k === "ArrowRight"
        ? wrap(active + 1)
        : k === "ArrowLeft"
          ? wrap(active - 1)
          : k === "Home"
            ? 0
            : k === "End"
              ? n - 1
              : -1;
    if (to < 0) return;
    e.preventDefault();
    if (k === "ArrowRight") step(1);
    else if (k === "ArrowLeft") step(-1);
    else goTo(to, k === "Home" ? -1 : 1);
    (bar.current?.children[to] as HTMLElement)?.focus();
  };

  // one neighbour each side shows as a sliver at the screen edges
  const lo = Math.min(span[0], pos) - 1;
  const hi = Math.max(span[1], pos) + 1;
  const slots: number[] = [];
  for (let j = lo; j <= hi; j++) slots.push(j);

  const slot = "(100% + var(--rt-gap))";
  const paused = !inView || moving || ((hold || over) && !browsing);

  return (
    <div
      ref={root}
      // Pause only to let someone read: while the pointer is on the card (`over`), or
      // while keyboard focus is inside, and not right after they navigated
      // (`browsing`). A mouse click on a tab must not freeze the fill it restarted.
      onFocus={(e) => {
        setHold(e.target.matches(":focus-visible"));
        if (!e.target.closest('[role="tab"], .rt-arrow')) setBrowsing(false);
      }}
      onBlur={() => setHold(false)}
    >
      <style>{CSS}</style>
      {/* tabs line up with the cards' left edge */}
      <div className="-mx-[11px] flex items-center justify-between gap-6 sm:mx-0 sm:pl-[30px] sm:pr-[30px]">
        <div
          ref={bar}
          role="tablist"
          onKeyDown={onKey}
          className="rt-bar flex min-w-0 gap-1.5 overflow-x-auto px-6 sm:px-0"
        >
          {tabs.map((t, i) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={i === active}
              aria-controls="rt-panel"
              tabIndex={i === active ? 0 : -1}
              onClick={() => goTo(i, i < active ? -1 : 1)}
              className={`relative shrink-0 overflow-hidden rounded-[2px] bg-white px-[16px] py-[12px] text-[18px] leading-tight outline-none transition-colors duration-200 focus-visible:ring-1 focus-visible:ring-[#14110e] ${
                i === active
                  ? "text-[#14110e]"
                  : "text-[#6f6f6c] hover:text-[#14110e]"
              }`}
            >
              {i === active && (
                <span
                  key={run}
                  aria-hidden
                  className="absolute inset-0 origin-left bg-[#dededb] will-change-transform"
                  style={
                    // a transform runs on the compositor, so the fill never stutters
                    reduced
                      ? undefined
                      : {
                          transform: "scaleX(0)",
                          animation: `rt-fill ${duration}s linear forwards`,
                          animationPlayState: paused ? "paused" : "running",
                        }
                  }
                  onAnimationEnd={() => moveTo(pos + 1, false)}
                />
              )}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
        {action}
      </div>

      <div
        id="rt-panel"
        ref={panel}
        data-show={over || moving || dragX !== null}
        onMouseEnter={() => {
          setOver(true);
          setBrowsing(false);
        }}
        onMouseLeave={() => setOver(false)}
        role="tabpanel"
        aria-labelledby={`tab-${tabs[active].id}`}
        className="relative mx-[13px] mt-6 touch-pan-y [--rt-gap:20px] sm:mx-[30px] sm:mt-7 sm:[--rt-gap:45px]"
        onPointerDown={(e) => {
          swiped.current = false;
          if (e.pointerType === "mouse" || moving) return;
          drag.current = e.clientX;
        }}
        onPointerMove={(e) => {
          if (drag.current === null) return;
          const dx = e.clientX - drag.current;
          if (dragX === null && Math.abs(dx) < 8) return;
          if (dragX === null) e.currentTarget.setPointerCapture(e.pointerId);
          setDragX(dx);
        }}
        onPointerUp={() => {
          const dx = dragX;
          drag.current = null;
          if (dx === null) return;
          // only the click that immediately follows a drag is swallowed; a touch drag
          // produces none, so the flag must not outlive this gesture
          swiped.current = true;
          window.setTimeout(() => (swiped.current = false), 60);
          const w = panel.current?.clientWidth ?? 1;
          setDragX(null);
          // released past a quarter (or 50px): commit; the track animates on from
          // wherever the finger left it, since the transition picks up mid-flight
          if (Math.abs(dx) > Math.min(50, w / 4)) step(dx < 0 ? 1 : -1);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragX(null);
        }}
        onClickCapture={(e) => {
          // a swipe that ends on the card's link must not open it
          if (!swiped.current) return;
          swiped.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        {/* every slot shares one grid cell and is offset by its own position, so the
            panel's height is a card's height and only the track's transform animates */}
        <div
          className="grid will-change-transform"
          style={{
            transform: `translate3d(calc(${-pos} * ${slot} + ${dragX ?? 0}px),0,0)`,
            transition:
              dragX !== null || reduced
                ? "none"
                : `transform ${SLIDE}ms ${EASE}`,
          }}
          onTransitionEnd={(e) => {
            if (e.target === e.currentTarget && e.propertyName === "transform")
              settle();
          }}
        >
          {slots.map((j) => {
            const centred = j === pos;
            return (
              <div
                key={j}
                aria-hidden={!centred}
                inert={!centred}
                className="relative [grid-area:1/1]"
                style={{ transform: `translate3d(calc(${j} * ${slot}),0,0)` }}
              >
                {children(
                  wrap(j),
                  centred && !moving && dragX === null && inView,
                  centred,
                )}
              </div>
            );
          })}
        </div>

        {/* arrows belong to the panel, not the cards, so they hold still while cards move */}
        {[-1, 1].map((d) => (
          <button
            key={d}
            type="button"
            aria-label={d < 0 ? "Previous" : "Next"}
            onClick={() => step(d as 1 | -1)}
            onPointerDown={(e) => e.stopPropagation()}
            className={`rt-arrow absolute top-1/2 z-20 hidden h-[58px] w-[112px] items-center justify-center rounded-[4px] bg-white/[0.1] text-white/60 outline-none backdrop-blur-[10px] hover:bg-white/[0.55] hover:text-white focus-visible:ring-2 focus-visible:ring-white md:flex [@media(hover:none)]:!hidden ${d < 0 ? "left-[42px] rt-l" : "right-[42px] rt-r"}`}
          >
            <svg
              width="30"
              height="22"
              viewBox="0 0 30 22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="butt"
              strokeLinejoin="miter"
              aria-hidden
              className={d < 0 ? "" : "rotate-180"}
            >
              <path d="M30 11H2M11 1.5L2 11l9 9.5" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}
