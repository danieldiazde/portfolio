"use client";

import { resumes } from "@/content/resumes";
import { site } from "@/content/site";
import { getSocial } from "@/content/socials";
import { ArrowUpRight } from "./arrow";
import { FooterNoise } from "./footer-noise";

const label =
  "text-[12px] font-medium uppercase leading-[1.05] tracking-[0.03rem] text-[#faf9f5]/55";
const link =
  "block w-fit text-[clamp(1.25rem,calc(var(--vw)*1.45),1.5rem)] leading-[1.45] tracking-[-0.02em] text-[#faf9f5] transition-opacity duration-200 hover:opacity-60 focus-visible:opacity-60 focus-visible:underline focus-visible:underline-offset-4 outline-none";

/**
 * Anduril's footer layout, floating in the diffusion model's pure noise: grain drifts
 * across the whole background behind real, clickable text.
 */
export function FooterSection() {
  const email = getSocial("Email");
  const linkedin = getSocial("LinkedIn");
  const github = getSocial("GitHub");
  const resume = resumes[0];

  const columns = [
    {
      title: "Sections",
      items: [
        { label: "Experience", href: "#experience" },
        { label: "Projects", href: "#projects" },
        { label: "Education", href: "#education" },
      ],
    },
    {
      title: "Work with me",
      items: [{ label: "CV", href: resume.href, external: true, arrow: true }],
    },
    {
      title: "Social",
      items: [
        ...(linkedin
          ? [{ label: "LinkedIn", href: linkedin.href, external: true }]
          : []),
        ...(github
          ? [{ label: "GitHub", href: github.href, external: true }]
          : []),
      ],
    },
  ];

  return (
    <footer className="relative overflow-hidden bg-black text-[#faf9f5]">
      <FooterNoise />

      <div className="relative grid min-h-[min(720px,100svh)] grid-rows-[1fr_auto] gap-16 px-[var(--gutter)] pb-28 pt-16 sm:pb-12 md:pb-16 md:pt-20">
        <div className="grid gap-14 md:grid-cols-2">
          <a
            href="#top"
            className="w-fit text-[clamp(1.75rem,calc(var(--vw)*2),2.25rem)] font-semibold leading-none tracking-[-0.04em] outline-none focus-visible:underline focus-visible:underline-offset-4"
          >
            Daniel Diaz de Leon
          </a>
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3"
          >
            {columns.map((c) => (
              <div key={c.title}>
                <p className={label}>{c.title}</p>
                <ul className="mt-8">
                  {c.items.map((i) => (
                    <li key={i.label}>
                      <a
                        href={i.href}
                        target={
                          "external" in i && i.external ? "_blank" : undefined
                        }
                        rel={
                          "external" in i && i.external
                            ? "noreferrer"
                            : undefined
                        }
                        className={link}
                      >
                        {i.label}
                        {"arrow" in i && i.arrow && (
                          <>
                            &nbsp;
                            <ArrowUpRight />
                          </>
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="grid items-end gap-12 md:grid-cols-2">
          <div className="max-md:order-2">
            <p
              suppressHydrationWarning
              className="text-[12px] font-medium uppercase tracking-[0.03rem]"
            >
              Copyright © {new Date().getFullYear()} Daniel Diaz de Leon
            </p>
            <p className="mt-4 text-[14px] text-[#faf9f5]/55">
              {site.location}
            </p>
          </div>
          {email && (
            <div className="grid sm:grid-cols-3 sm:gap-x-6">
              <div className="sm:col-start-3">
                <p className={label}>Contact</p>
                <a
                  href={email.href}
                  className="mt-8 block w-fit break-all text-[clamp(13px,calc(var(--vw)*0.92),15px)] leading-snug tracking-[-0.01em] outline-none transition-opacity duration-200 hover:opacity-60 focus-visible:opacity-60 focus-visible:underline focus-visible:underline-offset-4 sm:break-normal"
                >
                  {email.href.replace(/^mailto:/, "")}
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
