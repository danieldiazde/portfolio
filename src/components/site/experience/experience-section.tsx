"use client";

import { experienceItems } from "@/content/experience";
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

/** One job at a time: a particle vignette on one side, the facts on the other. */
/** Seconds each job stays up before the next slides in. */
const ROTATE_SECONDS = 7;
const CARD =
  "relative h-[82svh] overflow-hidden rounded-[10px] bg-[#0b0e16] md:aspect-[1.6/1] md:h-auto md:rounded-[12px]";

export function ExperienceSection() {
  return (
    <section
      id="experience"
      className={`min-h-svh overflow-x-clip bg-[#f0f0ee] px-[11px] pb-[clamp(120px,26svh,240px)] pt-[94px] sm:px-[18px] sm:pt-[128px]`}
    >
      <h2 className="sr-only">Experience</h2>
      <div>
        <RotatingTabs tabs={tabs} duration={ROTATE_SECONDS}>
          {(i, active) => {
            const item = experienceItems[i];
            return (
              <div className={CARD}>
                {item.photo && <CityPhoto id={item.photo} active={active} />}
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  className={`group absolute left-4 top-4 block rounded-[4px] bg-[#26292c] w-[calc(100%-2rem)] p-6 text-white outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#faf9f5] md:left-7 md:top-7 md:w-[36%] md:px-7 md:py-6`}
                >
                  <p className="text-[13px] uppercase tracking-[0.04em]">
                    {item.organization.split(" – ")[0]} ·{" "}
                    {eyebrowPeriod(item.period)}
                  </p>
                  <h3 className="mt-6 text-[clamp(1.4rem,calc(var(--vw)*2.3),2.1rem)] font-medium leading-[1.1] tracking-[-0.03em] md:mt-8">
                    {item.title} <span className="inline-block">↗</span>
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
