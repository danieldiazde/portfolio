"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { showcase, type ShowcaseItem } from "@/content/showcase";
import { ArrowUpRight } from "./arrow";

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E\")";

// Each project's banner is a still from the diffusion model generating a shape for
// it; projects without an image get the grey placeholder.
function Banner({ item }: { item: ShowcaseItem }) {
  return (
    <div className="relative aspect-[2/1] overflow-hidden rounded-[4px] bg-[#0b0a12] md:aspect-auto md:h-full">
      {item.image ? (
        <Image
          src={item.image}
          alt=""
          fill
          sizes="(min-width: 768px) 58vw, 100vw"
          className="object-cover"
          style={{ objectPosition: item.focus }}
        />
      ) : (
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#f3f3f1,#dcdcd8)]">
          <div
            className="absolute inset-0 opacity-[0.18] mix-blend-multiply"
            style={{ backgroundImage: GRAIN }}
          />
        </div>
      )}
      {item.credit && (
        <span className="pointer-events-none absolute bottom-2 right-3 rounded-[3px] bg-black/45 px-1.5 py-0.5 text-[11px] text-white">
          {item.credit}
        </span>
      )}
    </div>
  );
}

// Anduril-style hover: a dark layer grows up from the bottom of the row and
// the text turns light. Desktop pointers only; keyboard focus shows it too.
// "Hover" is the row's data-hot, not CSS :hover, which Chrome freezes while the page
// scrolls (a row stayed lit under a cursor that had long left it).
// Class names are written out in full so Tailwind can find them.
// Timing is Anduril's own (their style.css and ArsenalItem script): the fill and the
// text colour both run `.3s ease-out`, together, no delay. That ease-out is the CSS
// keyword (ease-css-out in tailwind.config), which glides in; Tailwind's ease-out is
// (0,0,.2,1) and lurches. The link comes up from behind a clip in 500ms easeOutExpo.
const EASE = "duration-300 ease-css-out motion-reduce:transition-none";
const TEXT = `transition-colors ${EASE} md:[@media(hover:hover)]:group-data-[hot=true]:text-[#f0f0ee] group-focus-visible:text-[#f0f0ee]`;
const REVEAL =
  "transition-transform duration-500 ease-out-expo motion-reduce:transition-none";

function Row({
  item,
  index,
  hot,
}: {
  item: ShowcaseItem;
  index: number;
  hot: boolean;
}) {
  // rows without a link ("In the works") don't react to hover or focus
  const live = !!item.href;
  const text = live ? TEXT : "";
  const body = (
    <>
      {live && (
        <span
          aria-hidden
          className={`pointer-events-none absolute -bottom-px -top-px -inset-x-[var(--gutter)] origin-bottom scale-y-0 bg-[#14110e] transition-transform ${EASE} md:[@media(hover:hover)]:group-data-[hot=true]:scale-y-100 group-focus-visible:scale-y-100`}
        />
      )}
      <div className="relative grid gap-6 md:h-[calc(var(--vw)*12)] md:grid-cols-[38%_58%] md:justify-between md:gap-0">
        <div className="max-md:contents md:flex md:flex-col md:justify-between md:gap-6">
          <h3
            className={`order-1 text-[clamp(2.25rem,calc(var(--vw)*3.6),3.75rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-[#14110e] md:order-none ${text}`}
          >
            {item.title}
          </h3>
          <div className="relative order-2 md:order-none">
            <p
              className={`max-w-[42ch] text-[13px] font-medium uppercase leading-[1.05] tracking-[0.037rem] text-[#14110e] md:text-[12px] md:tracking-[0.03rem] ${text}`}
            >
              {item.tagline}
            </p>
            {/* The tagline stays on the image's bottom edge; the link hangs below it
                in the row's bottom padding, so nothing else moves. With a mouse it
                slides up from behind its own clip edge on hover, no fade, as Anduril's
                does; on touch screens it is always there, and phones stack it above
                the image, as Anduril's phone layout does. */}
            {item.href && (
              <span className="block overflow-hidden md:absolute md:left-0 md:top-full">
                <span
                  className={`flex items-center gap-2.5 whitespace-nowrap pt-4 text-[15px] text-[#6f6f6c] ${REVEAL} md:text-[14px] md:[@media(hover:hover)]:translate-y-full md:[@media(hover:hover)]:text-[#a1a1a1] md:[@media(hover:hover)]:group-data-[hot=true]:translate-y-0 group-focus-visible:translate-y-0 group-focus-visible:text-[#a1a1a1]`}
                >
                  {item.title}
                  <ArrowUpRight />
                </span>
              </span>
            )}
          </div>
        </div>
        <div className="order-3 max-md:mt-3 md:order-none">
          <Banner item={item} />
        </div>
      </div>
    </>
  );
  // touch screens show the link line for good, so the padding it hangs in grows to fit
  const cls = `group relative block border-t border-[#14110e]/25 pb-14 pt-8 outline-none ${live ? "data-[hot=true]:z-10 focus-visible:z-10" : ""} md:pb-[calc(var(--vw)*4.4)] md:pt-[calc(var(--vw)*2.1)] md:[@media(hover:none)]:pb-[calc(var(--vw)*4.4_+_40px)]`;
  return item.href ? (
    <a
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
      data-row={index}
      data-hot={hot}
      className={cls}
    >
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/**
 * The row under the mouse, re-checked on every mouse move and every scroll frame, so
 * a row lights up or goes dark the moment the cursor is over it or not, scrolling or
 * not. -1 when the mouse is over no row.
 */
function useHotRow(list: RefObject<HTMLDivElement | null>) {
  const [hot, setHot] = useState(-1);
  useEffect(() => {
    let x = -1;
    let y = -1;
    let raf = 0;
    const update = () => {
      raf = 0;
      const row =
        x < 0
          ? null
          : document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-row]");
      setHot(row && list.current?.contains(row) ? Number(row.dataset.row) : -1);
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      queue();
    };
    // the pointer left the window
    const out = (e: PointerEvent) => {
      if (e.relatedTarget) return;
      x = -1;
      queue();
    };
    const scroller = document.getElementById("page-scroll") ?? window;
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", out);
    scroller.addEventListener("scroll", queue, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", out);
      scroller.removeEventListener("scroll", queue);
    };
  }, [list]);
  return hot;
}

export function ProjectsSection() {
  const list = useRef<HTMLDivElement>(null);
  const hot = useHotRow(list);
  // no closing line, button or bottom padding: the last row's hover fill runs
  // straight into the next section, as on Anduril
  return (
    <section
      id="projects"
      className="scroll-mt-[90px] bg-white px-[var(--gutter)] pt-[clamp(40px,calc(var(--vw)*3.2),64px)]"
    >
      <h2 className="sr-only">Projects</h2>
      <div ref={list}>
        {showcase.map((item, i) => (
          <Row key={item.title} item={item} index={i} hot={hot === i} />
        ))}
      </div>
    </section>
  );
}
