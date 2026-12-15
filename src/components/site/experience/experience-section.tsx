"use client";

import { experienceItems } from "@/content/experience";
import { ArrowUpRight } from "../arrow";
import { RotatingTabs } from "../rotating-tabs";
import { CityPhoto } from "./city-photo";

const tabs = experienceItems.map((e) => ({
  id: e.organization.split(" ").slice(0, 2).join("-").toLowerCase(),
  label: e.organization.split(" – ")[0],
}));

/** "Jun 2026 – Jan 2027" becomes "2026–2027"; a lone season stays as written. */
function eyebrowPeriod(period: string) {
  const y = [...new Set(period.match(/\d{4}/g) ?? [])];
  return y.length > 1 ? `${y[0]}–${y[y.length - 1]}` : period;
}

/**
 * One job at a time. Wide screens put the facts in a dark panel on the photo; phones
 * show the photo alone, with the facts centred under it, as on Palantir.
 */
/** Seconds each job stays up before the next slides in. */
const ROTATE_SECONDS = 7;
const CARD =
  "relative aspect-[15/13] overflow-hidden rounded-[8px] bg-[#0b0e16] md:aspect-[1.6/1] md:rounded-[12px]";

export function ExperienceSection() {
  return (
    <section
      id="experience"
      className="min-h-svh overflow-x-clip bg-[#f0f0ee] px-[11px] py-20 max-md:flex max-md:flex-col max-md:justify-center sm:px-[18px] md:pb-[clamp(120px,26svh,240px)] md:pt-[128px]"
    >
      <h2 className="sr-only">Experience</h2>
      <div>
        <RotatingTabs tabs={tabs} duration={ROTATE_SECONDS}>
          {(i, active, centred) => {
            const item = experienceItems[i];
            return (
              <div className="relative">
                <div className={CARD}>
                  {item.photo && <CityPhoto id={item.photo} active={active} />}
                </div>
                {/* on phones the cards either side peek in, so only the centred
                    card's caption shows: the old one fades out quickly as its card
                    leaves, and the new one fades in as its card arrives */}
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  className={`mx-auto mt-6 block w-fit max-w-full rounded-[4px] px-2 text-center text-[#14110e] outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-[#14110e] md:absolute md:left-7 md:top-7 md:mx-0 md:mt-0 md:w-[36%] md:bg-[#26292c] md:px-7 md:py-6 md:text-left md:text-white md:focus-visible:ring-inset md:focus-visible:ring-[#faf9f5] ${centred ? "max-md:delay-150 max-md:duration-500" : "max-md:opacity-0 max-md:duration-200"}`}
                >
                  <p className="text-[15px] uppercase tracking-[0.04em] text-[#3d3d3a] md:text-[13px] md:text-white">
                    {item.organization.split(" – ")[0]} ·{" "}
                    {eyebrowPeriod(item.period)}
                  </p>
                  <h3 className="mt-3 text-[22px] leading-[1.2] tracking-[-0.025em] md:mt-8 md:text-[clamp(1.4rem,calc(var(--vw)*2.3),2.1rem)] md:font-medium md:leading-[1.1] md:tracking-[-0.03em]">
                    {item.title}&nbsp;
                    <ArrowUpRight className="align-[0.02em]" />
                  </h3>
                </a>
              </div>
            );
          }}
        </RotatingTabs>
      </div>
    </section>
  );
}
