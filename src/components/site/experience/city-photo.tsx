"use client";

import { useReducedMotionSafe as useReducedMotion } from "@/components/site/use-reduced-motion";
import type { CSSProperties } from "react";
import { photoCredits, type CityId as PhotoId } from "@/content/credits";
import mexicoOutline from "@/content/outlines/mexico-city-outline.json";
import pittsburghOutline from "@/content/outlines/pittsburgh-outline.json";

/** Widths each city photo is pre-rendered at, in public/images/experience/<id>/<w>.jpg. */
const WIDTHS = [1280, 1920, 2560, 3840];
/** Narrow cards crop the photo to their height, so it runs about twice their width. */
const SIZES = "(max-width: 767px) 200vw, 125vw";

type Outline = { w: number; h: number; groups: { d: string; len: number }[] };

const OUTLINES: Record<PhotoId, Outline> = {
  pittsburgh: pittsburghOutline,
  "mexico-city": mexicoOutline,
};

/**
 * Where the frame sits on the photo, as 0-1 fractions, for wide and for narrow cards.
 * The photo and its traced outline share one box, so they always line up.
 */
const FOCUS: Record<
  PhotoId,
  {
    wide: [number, number];
    /** Zoom on wide cards, to push the city clear of the text panel. */
    zoom: number;
    narrow: [number, number];
    /** Narrow cards: drop the photo this far down so the text panel sits over sky. */
    drop: string;
    /** Colour of the photo's top edge, which fills the gap above it. */
    sky: string;
  }
> = {
  pittsburgh: {
    wide: [0.4, 0.2],
    zoom: 1.25,
    narrow: [0.6, 0],
    drop: "200px",
    sky: "#1e1b47",
  },
  "mexico-city": {
    wide: [0.5, 0],
    zoom: 1,
    narrow: [0.62, 0],
    drop: "190px",
    sky: "#295398",
  },
};

const CSS = `
.city{container-type:size}
.city .fit{position:absolute;--w:calc(max(100cqw,100cqh*var(--ar))*var(--z));--h:calc(max(100cqh,100cqw/var(--ar))*var(--z));width:var(--w);height:var(--h);
left:calc((100cqw - var(--w))*var(--wx));top:calc((100cqh - var(--h))*var(--wy))}
@media (max-width:767px){.city .fit{height:calc(100cqh - var(--mt));width:calc((100cqh - var(--mt))*var(--ar));top:var(--mt);left:calc((100cqw - (100cqh - var(--mt))*var(--ar))*var(--nx));
-webkit-mask-image:linear-gradient(to bottom,transparent,#000 14%);mask-image:linear-gradient(to bottom,transparent,#000 14%)}}
.city .lines{display:none}
.city.accent .lines{display:block;animation:city-out .8s ease-in 1.7s forwards}
.city.accent .lines path{stroke-dasharray:1;stroke-dashoffset:1;animation:city-draw .6s cubic-bezier(.4,.1,.3,1) calc(var(--i)*36ms) forwards}
@keyframes city-draw{to{stroke-dashoffset:0}}
@keyframes city-out{to{opacity:0}}
@media (prefers-reduced-motion:reduce){.city .lines{display:none!important}}`;

/**
 * A card's city photo. The photo is always visible; each time its card settles into
 * the centre of the carousel while on screen, the photo's traced outline sweeps over
 * it once and fades. Nothing plays while the card is moving, and there is no hidden
 * state that could leave a card blank.
 */
export function CityPhoto({
  id,
  active = false,
}: {
  id: PhotoId;
  /** The centred, settled card, while the carousel is on screen. */
  active?: boolean;
}) {
  const reduced = !!useReducedMotion();
  const credit = photoCredits[id];
  const srcSet = (widths: number[]) =>
    widths.map((w) => `/images/experience/${id}/${w}.jpg ${w}w`).join(", ");
  const outline = OUTLINES[id];
  const focus = FOCUS[id];
  const mode = active && !reduced ? "accent" : "shown";

  const vars = {
    "--ar": outline.w / outline.h,
    "--z": focus.zoom,
    "--wx": focus.wide[0],
    "--wy": focus.wide[1],
    "--nx": focus.narrow[0],
    "--ny": focus.narrow[1],
    "--mt": focus.drop,
  } as CSSProperties;

  return (
    <div
      className={`city absolute inset-0 overflow-hidden ${mode}`}
      style={{ backgroundColor: focus.sky }}
    >
      <style>{CSS}</style>
      <div className="fit" style={vars}>
        {/* Pre-sized files rather than next/image: the optimizer can take minutes to
            encode a 4K photo to WebP without sharp, leaving the card blank meanwhile.
            Wide cards zoom the photo up to 1.25×, hence the larger `sizes`. Phones and
            tablets stop at 2560: on their dense screens the 4K file looks the same and
            costs over a megabyte more. */}
        <picture>
          <source
            media="(max-width: 1023px)"
            srcSet={srcSet(WIDTHS.filter((w) => w <= 2560))}
            sizes={SIZES}
          />
          <img
            src={`/images/experience/${id}/1920.jpg`}
            srcSet={srcSet(WIDTHS)}
            sizes={SIZES}
            alt=""
            decoding="async"
            className="photo absolute inset-0 h-full w-full"
          />
        </picture>
        <svg
          viewBox={`0 0 ${outline.w} ${outline.h}`}
          className="lines pointer-events-none absolute inset-0 h-full w-full"
          fill="none"
          stroke="#fff6e8"
          strokeOpacity={0.9}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {outline.groups.map((g, i) => (
            <path
              key={i}
              d={g.d}
              pathLength={1}
              style={{ "--i": i } as CSSProperties}
            />
          ))}
        </svg>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(65%_75%_at_0%_0%,rgba(0,0,0,0.5),transparent)]" />
      <a
        href={credit.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        draggable={false}
        className="absolute bottom-3 right-4 text-[11px] text-white/85 [text-shadow:0_1px_3px_rgba(0,0,0,0.6)] transition-opacity hover:text-white"
      >
        Photo: {credit.author} / {credit.license}
      </a>
    </div>
  );
}
