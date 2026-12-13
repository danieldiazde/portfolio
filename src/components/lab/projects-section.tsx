import Image from "next/image";
import { showcase, type ShowcaseItem } from "@/content/showcase";

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E\")";

// Each project's banner is a still from the diffusion model generating a shape for
// it; projects without an image get the grey placeholder.
function Banner({ item }: { item: ShowcaseItem }) {
  return (
    <div className="relative aspect-[2.4/1] overflow-hidden rounded-[4px] bg-[#0b0a12] md:aspect-auto md:h-full">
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
// Class names are written out in full so Tailwind can find them.
const EASE = "duration-700 ease-out motion-reduce:transition-none";
// The text colour trails the fill: it waits 250ms on the way in, then turns light
// while the dark layer is already rising behind it. Leaving has no delay.
const TEXT_EASE =
  "transition-colors duration-500 ease-out motion-reduce:transition-none";
const TEXT = `${TEXT_EASE} md:[@media(hover:hover)]:group-hover:text-[#f0f0ee] md:[@media(hover:hover)]:group-hover:delay-[250ms] group-focus-visible:text-[#f0f0ee] group-focus-visible:delay-[250ms]`;

function Row({ item }: { item: ShowcaseItem }) {
  // rows without a link ("In the works") don't react to hover or focus
  const live = !!item.href;
  const text = live ? TEXT : "";
  const body = (
    <>
      {live && (
        <span
          aria-hidden
          className={`pointer-events-none absolute -bottom-px -top-px -inset-x-[var(--gutter)] origin-bottom scale-y-0 bg-[#14110e] transition-transform ${EASE} md:[@media(hover:hover)]:group-hover:scale-y-100 group-focus-visible:scale-y-100`}
        />
      )}
      <div className="relative grid gap-6 md:h-[calc(var(--vw)*12)] md:grid-cols-[38%_58%] md:justify-between md:gap-0">
        <div className="max-md:contents md:flex md:flex-col md:justify-between md:gap-6">
          <h3
            className={`order-1 text-[clamp(2.25rem,calc(var(--vw)*3.6),3.75rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-[#14110e] md:order-none ${text}`}
          >
            {item.title}
            {live && (
              <span
                aria-hidden
                className="ml-2 hidden text-[0.55em] align-[0.35em] text-[#a1a1a1] [@media(hover:none)]:inline"
              >
                ↗
              </span>
            )}
          </h3>
          <div className="relative order-3 md:order-none">
            <p
              className={`max-w-[42ch] text-[13px] font-medium uppercase leading-[1.05] tracking-[0.037rem] text-[#14110e] md:text-[12px] md:tracking-[0.03rem] ${text}`}
            >
              {item.tagline}
            </p>
            {/* The tagline stays on the image's bottom edge; the link hangs below it
                in the row's bottom padding and rises in, so nothing else moves. */}
            {item.href && (
              <span
                className={`absolute left-0 top-full hidden translate-y-3 whitespace-nowrap pt-4 text-[14px] text-[#a1a1a1] opacity-0 transition-[opacity,transform] ${EASE} md:block md:[@media(hover:hover)]:group-hover:translate-y-0 md:[@media(hover:hover)]:group-hover:opacity-100 md:[@media(hover:hover)]:group-hover:delay-[150ms] group-focus-visible:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:delay-[150ms]`}
              >
                {item.title} ↗
              </span>
            )}
          </div>
        </div>
        <div className="order-2 md:order-none">
          <Banner item={item} />
        </div>
      </div>
    </>
  );
  const cls = `group relative block border-t border-[#14110e]/25 pb-14 pt-8 outline-none ${live ? "hover:z-10 focus-visible:z-10" : ""} md:pb-[calc(var(--vw)*4.4)] md:pt-[calc(var(--vw)*2.1)]`;
  return item.href ? (
    <a
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
      className={cls}
    >
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function ProjectsSection() {
  // no closing line, button or bottom padding: the last row's hover fill runs
  // straight into the next section, as on Anduril
  return (
    <section
      id="projects"
      className="scroll-mt-[90px] bg-white px-[var(--gutter)] pt-[clamp(40px,calc(var(--vw)*3.2),64px)]"
    >
      <h2 className="sr-only">Projects</h2>
      <div>
        {showcase.map((item) => (
          <Row key={item.title} item={item} />
        ))}
      </div>
    </section>
  );
}
