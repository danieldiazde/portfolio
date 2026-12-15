"use client";

import { useReducedMotionSafe as useReducedMotion } from "@/components/site/use-reduced-motion";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { KeyboardEvent, ReactNode } from "react";

export type Tab = { id: string; label: string };

/** Slide duration in ms. */
const SLIDE = 900;
/**
 * Palantir's curve, on wide screens. On a phone a card travels only ~340px, and that
 * curve hangs at the start and then rushes (it peaks at 2.9 times its average speed);
 * the phone's sets off sooner and peaks under 2 times, so the slide reads as one glide.
 */
const EASE = "cubic-bezier(0.65,0,0.35,1)";
const EASE_PHONE = "cubic-bezier(0.3,0,0.4,1)";
/** A finger lifting faster than this, in px/ms, flicks on to the next card. */
const FLICK = 0.3;
const CSS = `#rt-panel{--rt-ease:${EASE_PHONE}}@media (min-width:768px){#rt-panel{--rt-ease:${EASE}}}@keyframes rt-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}.rt-bar{scrollbar-width:none}.rt-bar::-webkit-scrollbar{display:none}.rt-arrow{opacity:0;transform:translate(var(--x,0),calc(-50% + 4px)) scale(.96);transition:opacity .35s cubic-bezier(.22,1,.36,1),transform .35s cubic-bezier(.22,1,.36,1),background-color .2s,color .2s}.rt-l{--x:-10px}.rt-r{--x:10px}#rt-panel[data-show=true] .rt-arrow,.rt-arrow:focus-visible{opacity:1;transform:translate(0,-50%) scale(1)}@media (prefers-reduced-motion:reduce){.rt-arrow,#rt-panel[data-show=true] .rt-arrow,.rt-arrow:focus-visible{transform:translateY(-50%)}}`;

/**
 * One item at a time with a row of tabs; the active tab fills up over `duration` seconds
 * and then the next item takes over. It keeps rotating on or off screen and under the
 * pointer, as Palantir's does; only a hidden page, a drag or keyboard focus holds it.
 *
 * The items sit on one endless track, indexed by an unbounded position `pos` (item
 * `pos mod n` is active). Every card in or near view stays mounted, so a slide only
 * moves the track's transform: nothing is built mid-motion, and a click during a
 * slide simply retargets it instead of queueing another.
 *
 * On touch, a finger can catch the track mid-slide. Let go, it carries on at the
 * finger's speed and eases into the nearest card, or the next one if flicked.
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
  /** Restarts the fill: a new item, or the page coming back (see `away`). */
  const [run, setRun] = useState(0);
  const runRef = useRef(0);
  runRef.current = run;
  /** How far in the fill (re)starts, in ms: 0 for a new item. */
  const [from, setFrom] = useState(0);
  const [inView, setInView] = useState(false);
  const [hold, setHold] = useState(false);
  /** Pointer on the card: shows the arrows (it does not pause anything). */
  const [over, setOver] = useState(false);
  /**
   * Set by a tab click, arrow, key or swipe: someone navigating is browsing, not
   * reading, so the keyboard-focus pause stands down and the new item's fill runs.
   * Re-armed when the pointer re-enters the card or focus moves into its content.
   */
  const [browsing, setBrowsing] = useState(false);
  /** The track's offset while a finger holds it, in px from the centred card's place. */
  const [dragX, setDragX] = useState<number | null>(null);
  const dragRef = useRef<number | null>(null);
  /**
   * The touch in progress: where the finger is measured from, the track's offset when
   * it was caught, and the finger's recent path (time, x) for its speed on release.
   */
  const drag = useRef<{
    x: number;
    from: number;
    trail: [number, number][];
  } | null>(null);
  /** The transition that eases the track in after a finger lets go; null for a slide. */
  const [glide, setGlide] = useState<string | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const swiped = useRef(false);
  const active = wrap(pos);

  const moveTo = (
    to: number,
    byUser = true,
    ease: { ms: number; curve: string } | null = null,
  ) => {
    if (to === pos || n < 2) return;
    if (byUser) setBrowsing(true);
    // An arrow rides out with its card and goes inert, so if one holds focus (it was
    // clicked or keyed, and then any move comes, the automatic ones included), focus
    // goes to the same arrow on the card coming in; otherwise it would drop to <body>.
    const f = document.activeElement;
    if (
      f instanceof HTMLElement &&
      f.matches(".rt-arrow") &&
      panel.current?.contains(f)
    )
      refocus.current = f.dataset.d === "-1" ? -1 : 1;
    setSpan(([a, b]) => [Math.min(a, pos, to), Math.max(b, pos, to)]);
    setPos(to);
    setRun((r) => r + 1);
    setFrom(0);
    setMoving(true);
    setGlide(ease && `transform ${ease.ms}ms ${ease.curve}`);
    // transitionend settles it; this is the fallback (e.g. reduced motion, hidden tab)
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(
      settle,
      reduced ? 0 : (ease?.ms ?? SLIDE) + 80,
    );
  };
  const settle = () => {
    window.clearTimeout(settleTimer.current);
    setMoving(false);
    setGlide(null);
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

  /** One step along the track, in px: a card and the gap after it. */
  const stepPx = () => {
    const p = panel.current;
    if (!p) return 1;
    const gap = parseFloat(getComputedStyle(p).getPropertyValue("--rt-gap"));
    // the exact width, not clientWidth: `pos` is unbounded, and a rounded width
    // drifts by a pixel for every two cards travelled
    return p.getBoundingClientRect().width + (gap || 0);
  };
  /** Where the track is right now, mid-slide or not, in px from the centred card's place. */
  const offsetNow = () => {
    const t = track.current;
    const tf = t ? getComputedStyle(t).transform : "none";
    const x = tf === "none" ? 0 : new DOMMatrixReadOnly(tf).m41;
    return x + posRef.current * stepPx();
  };
  /**
   * The finger lets go of the track at offset `x`, moving at `v` px/ms, having caught it
   * at offset `from`. A flick goes on to the next card that way; a drag from rest moves
   * on once past a quarter of the card (or 50px); a slide caught midway settles on the
   * nearest card. The track carries on at the finger's speed and eases in.
   */
  const release = (x: number, v: number, from: number) => {
    dragRef.current = null;
    setDragX(null);
    const one = stepPx();
    const at = pos - x / one;
    const past = Math.min(50, (panel.current?.clientWidth ?? 0) / 4);
    const to =
      Math.abs(v) > FLICK
        ? v < 0
          ? Math.floor(at + 0.2) + 1
          : Math.ceil(at - 0.2) - 1
        : Math.abs(from) < 1
          ? pos + (x < -past ? 1 : x > past ? -1 : 0)
          : Math.round(at);
    // what is left to travel, and the curve whose opening speed matches the finger's
    const left = -(to - pos) * one - x;
    const dist = Math.abs(left);
    const ms = Math.round(Math.min(640, Math.max(320, 260 + dist * 0.85)));
    const k =
      dist < 1
        ? 1
        : Math.min(6, Math.max(0.8, (v * Math.sign(left) * ms) / dist));
    const x1 = Math.min(0.3, 1 / k);
    const ease = {
      ms,
      curve: `cubic-bezier(${x1.toFixed(3)},${(x1 * k).toFixed(3)},0.25,1)`,
    };
    if (to !== pos) return moveTo(to, true, ease);
    // back into place; a slide that was caught still settles when it lands
    setGlide(`transform ${ms}ms ${ease.curve}`);
    if (!moving) return;
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(settle, reduced ? 0 : ms + 80);
  };

  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  /** The arrow that held focus as the track moved (see moveTo), to focus again. */
  const refocus = useRef<0 | 1 | -1>(0);
  useEffect(() => {
    const d = refocus.current;
    if (!d) return;
    refocus.current = 0;
    panel.current
      ?.querySelector<HTMLElement>(
        `[data-slot="${pos}"] .rt-arrow[data-d="${d}"]`,
      )
      ?.focus({ preventScroll: true });
  }, [pos]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    // On screen (for the card's own entrance, not the rotation) means some of it is in
    // the middle 60% of the window. Not a share of its own height: the carousel can be
    // taller than the window.
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      root: document.getElementById("page-scroll"),
      rootMargin: "-20% 0px -20% 0px",
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The page in a background tab (say, after opening a card's link) holds the
  // rotation: otherwise the fill runs out while they are away, and the carousel moves
  // on the instant they come back. Pausing the fill is not enough on its own: a hidden
  // page draws no frames, so the pause may never land, and on the first frame back the
  // fill's clock jumps past its end. So the page notes how far the fill had got when it
  // hid, and on the way back swaps in, before any frame, a fresh fill from that point.
  const fill = useRef<HTMLSpanElement>(null);
  const [away, setAway] = useState(false);
  useEffect(() => {
    let left: { run: number; at: number } | null = null;
    const on = () => {
      if (document.hidden) {
        const p = fill.current
          ?.getAnimations()[0]
          ?.effect?.getComputedTiming().progress;
        left =
          typeof p === "number"
            ? { run: runRef.current, at: p * duration * 1000 }
            : null;
        setAway(true);
        return;
      }
      const l = left;
      left = null;
      // if it moved on while away (a background tab that still drew frames), the new
      // item's fill is already right
      if (!l || l.run !== runRef.current) return setAway(false);
      // synchronous, so the old fill is gone before a frame can find it run out
      flushSync(() => {
        setAway(false);
        setFrom(l.at);
        setRun((r) => r + 1);
      });
    };
    on();
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, [duration]);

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

  // one neighbour each side shows as a sliver at the edges
  const lo = Math.min(span[0], pos) - 1;
  const hi = Math.max(span[1], pos) + 1;
  const slots: number[] = [];
  for (let j = lo; j <= hi; j++) slots.push(j);

  const slot = "(100% + var(--rt-gap))";
  // As on Palantir, the rotation keeps going whether or not the carousel is on screen
  // or under the pointer. It holds only while the page is in a background tab (`away`),
  // while a finger is dragging the card (so it cannot move on under the finger), and
  // for keyboard focus inside it (`hold`), so a keyboard user is not moved on mid-read;
  // that stands down once they navigate.
  const paused = away || moving || dragX !== null || (hold && !browsing);

  const arrow = (d: 1 | -1) => (
    <button
      key={d}
      type="button"
      data-d={d}
      aria-label={d < 0 ? "Previous" : "Next"}
      onClick={() => step(d)}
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
  );

  return (
    <div
      ref={root}
      // keyboard focus inside holds the rotation (see `paused`)
      onFocus={(e) => {
        setHold(e.target.matches(":focus-visible"));
        if (!e.target.closest('[role="tab"], .rt-arrow')) setBrowsing(false);
      }}
      onBlur={() => setHold(false)}
    >
      <style>{CSS}</style>
      {/* tabs line up with the cards' left edge. Phones show no tabs, as on Palantir:
          the cards either side peek in instead. The row stays for screen readers and
          comes up for a keyboard; it is never display:none, since its fill is what
          moves the carousel on. */}
      <div className="-mx-[11px] flex items-center justify-between gap-6 max-md:sr-only max-md:focus-within:not-sr-only sm:mx-0 sm:pl-[30px] sm:pr-[30px]">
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
                  ref={fill}
                  aria-hidden
                  className="absolute inset-0 origin-left bg-[#dededb] will-change-transform"
                  style={
                    // a transform runs on the compositor, so the fill never stutters
                    reduced
                      ? undefined
                      : {
                          transform: "scaleX(0)",
                          animation: `rt-fill ${duration}s linear ${-from}ms forwards`,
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
        // shown while the pointer is on the card, not on every slide: the arrows ride on
        // the cards, so an automatic slide would otherwise flash them across
        data-show={over || dragX !== null}
        onMouseEnter={() => {
          setOver(true);
          setBrowsing(false);
        }}
        onMouseLeave={() => setOver(false)}
        role="tabpanel"
        aria-labelledby={`tab-${tabs[active].id}`}
        // phones: the neighbours show as slim slivers, cut short of the screen edges
        className="relative mx-[17px] touch-pan-y [--rt-gap:10px] max-md:[clip-path:inset(-12px_-20px)] md:mx-[30px] md:mt-7 md:[--rt-gap:45px]"
        onPointerDown={(e) => {
          swiped.current = false;
          if (e.pointerType === "mouse") return;
          drag.current = {
            x: e.clientX,
            from: 0,
            trail: [[e.timeStamp, e.clientX]],
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          d.trail.push([e.timeStamp, e.clientX]);
          if (d.trail.length > 12) d.trail.shift();
          let dx = e.clientX - d.x;
          if (dragRef.current === null) {
            if (Math.abs(dx) < 8) return;
            // a drag, not a tap: catch the track where it is, even mid-slide, and go
            // on from there, less the 8px it took to tell (so the card does not jump)
            e.currentTarget.setPointerCapture(e.pointerId);
            window.clearTimeout(settleTimer.current);
            d.from = offsetNow();
            d.x += Math.sign(dx) * 8;
            dx = e.clientX - d.x;
          }
          dragRef.current = d.from + dx;
          setDragX(d.from + dx);
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          const x = dragRef.current;
          drag.current = null;
          if (!d || x === null) return;
          // only the click that immediately follows a drag is swallowed; a touch drag
          // produces none, so the flag must not outlive this gesture
          swiped.current = true;
          window.setTimeout(() => (swiped.current = false), 60);
          // the finger's speed over its last 100ms; none if it rested before lifting
          const last = d.trail[d.trail.length - 1];
          let first = last;
          for (const p of d.trail)
            if (last[0] - p[0] <= 100) {
              first = p;
              break;
            }
          const dt = last[0] - first[0];
          const v =
            e.timeStamp - last[0] > 80 || dt < 8
              ? 0
              : (last[1] - first[1]) / dt;
          release(x, v, d.from);
        }}
        onPointerCancel={() => {
          const d = drag.current;
          const x = dragRef.current;
          drag.current = null;
          if (d && x !== null) release(x, 0, d.from);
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
          ref={track}
          className="grid will-change-transform"
          style={{
            transform: `translate3d(calc(${-pos} * ${slot} + ${dragX ?? 0}px),0,0)`,
            transition:
              dragX !== null || reduced
                ? "none"
                : (glide ?? `transform ${SLIDE}ms var(--rt-ease)`),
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
                data-slot={j}
                aria-hidden={!centred}
                inert={!centred}
                className="relative [grid-area:1/1]"
                style={{ transform: `translate3d(calc(${j} * ${slot}),0,0)` }}
              >
                {/* a finger merely holding the centred card leaves it active, so
                    letting it back into place does not replay its entrance */}
                {children(wrap(j), centred && !moving && inView, centred)}
                {/* each card carries its own arrows: they hold their place on the
                    image and slide out with it, while the next card brings its own */}
                {arrow(-1)}
                {arrow(1)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
