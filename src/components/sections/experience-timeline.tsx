"use client";

import { motion } from "framer-motion";
import { createT } from "@/content/copy";
import { experienceItems } from "@/content/experience";

export function ExperienceTimeline() {
  const t = createT("experience");

  return (
    <section id="experience" className="scroll-mt-20 py-16 sm:py-20">
      <div className="site-container">
        <h2 className="mb-8 text-3xl text-foreground sm:text-4xl">
          {t("title")}
        </h2>

        <div className="border-t border-line">
          {experienceItems.map((item, index) => {
            const { title, organization, period } = item;

            return (
              <motion.article
                key={`${title}-${period}-${index}`}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-10% 0px -10% 0px" }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="grid gap-2 border-b border-line py-7 md:grid-cols-[13rem_1fr] md:gap-10"
              >
                <p className="text-sm text-muted-foreground md:pt-1.5">
                  {period}
                </p>
                <div>
                  <h3 className="font-serif text-xl tracking-tight text-foreground">
                    {title}
                  </h3>
                  <p className="mt-1 text-sm text-primary">
                    {organization}
                    {item.location ? ` · ${item.location}` : ""}
                  </p>
                  {item.bullets.length > 0 ? (
                    <ul className="mt-3 list-disc space-y-1.5 pl-4 text-sm leading-6 text-muted-foreground marker:text-line">
                      {item.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
