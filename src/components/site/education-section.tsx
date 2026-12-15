"use client";

import { useReducedMotionSafe as useReducedMotion } from "@/components/site/use-reduced-motion";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { photoCredits } from "@/content/credits";
import { educationShowcase as edu } from "@/content/education";

const CSS = `@keyframes edu-push{from{transform:scale(1)}to{transform:scale(1.08)}}
.edu-push{animation:edu-push 20s ease-in-out infinite alternate}
@media (prefers-reduced-motion:reduce){.edu-push{animation:none}}`;

function Media() {
  const video = useRef<HTMLVideoElement>(null);
  const reduced = !!useReducedMotion();
  const m = edu.media;

  useEffect(() => {
    if (reduced) video.current?.pause();
  }, [reduced]);

  return m.kind === "video" ? (
    <video
      ref={video}
      className="absolute inset-0 h-full w-full object-cover"
      src={m.src}
      poster={m.poster}
      autoPlay={!reduced}
      muted
      loop
      playsInline
    />
  ) : (
    <Image
      src={m.src}
      alt=""
      fill
      sizes="(min-width: 768px) 50vw, 100vw"
      quality={80}
      className="edu-push object-cover object-[30%_50%]"
    />
  );
}

// Palantir's split: a photo on the left and a white card on the right, the same
// height, on the light grey page. The card centres the school, the degree and
// two numbers.
export function EducationSection() {
  const credit = edu.media.credit ? photoCredits[edu.media.credit] : null;
  const [degree, gpa, scholarship] = edu.facts;
  return (
    <section
      id="education"
      className="bg-[#f0f0ee] px-[var(--gutter)] py-[clamp(100px,16svh,160px)]"
    >
      <style>{CSS}</style>
      <h2 className="sr-only">Education</h2>
      <div className="grid gap-4 md:grid-cols-2 md:gap-[calc(var(--vw)*3.3)]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[6px] bg-[#1b2a3a] md:aspect-[1.39/1]">
          <Media />
          {credit && (
            <a
              href={credit.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-3 right-4 text-[11px] text-white/80 [text-shadow:0_1px_3px_rgba(0,0,0,0.7)] transition-opacity hover:text-white focus-visible:text-white focus-visible:underline focus-visible:underline-offset-2 focus-visible:outline-none"
            >
              Photo: {credit.author} / {credit.license}
            </a>
          )}
        </div>
        <div className="flex flex-col items-center justify-center rounded-[6px] bg-white px-6 py-16 text-center md:px-[calc(var(--vw)*4)] md:py-10">
          <h3 className="text-[clamp(2.25rem,calc(var(--vw)*3.4),3.5rem)] font-medium leading-[1.05] tracking-[-0.035em] text-[#14110e]">
            {edu.school}
          </h3>
          <p className="mt-8 max-w-[26ch] text-[clamp(1.25rem,calc(var(--vw)*1.8),1.875rem)] leading-[1.15] tracking-[-0.02em] text-[#14110e]">
            {degree.value} in {degree.label},{" "}
            <span className="whitespace-nowrap">{edu.years}</span>
          </p>
          <dl className="mt-12 flex gap-[clamp(32px,calc(var(--vw)*4),64px)]">
            {[gpa, scholarship].map((f) => (
              <div key={f.value} className="flex flex-col items-center">
                <dd className="text-[clamp(1.75rem,calc(var(--vw)*2.4),2.5rem)] font-medium leading-none tracking-[-0.03em] text-[#14110e]">
                  {f.value}
                </dd>
                <dt className="mt-3 max-w-[22ch] text-[12px] font-medium uppercase leading-[1.2] tracking-[0.03rem] text-[#6b6b68]">
                  {f.label}
                </dt>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
