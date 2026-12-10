"use client";

import { motion, useReducedMotion } from "framer-motion";
import { createT } from "@/content/copy";
import { education } from "@/content/education";

export function EducationSection() {
  const t = createT("nav");
  const reducedMotion = useReducedMotion();
  const reveal = {
    hidden: { opacity: 0, y: 8 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <section
      id="education"
      aria-labelledby="education-title"
      className="site-container scroll-mt-20 py-16 sm:py-20"
    >
      <motion.div
        initial={reducedMotion ? false : "hidden"}
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={{
          hidden: {},
          visible: {
            transition: { staggerChildren: reducedMotion ? 0 : 0.08 },
          },
        }}
        className="relative border-t border-line pt-10"
      >
        <motion.div
          variants={reveal}
          transition={{
            duration: reducedMotion ? 0 : 0.45,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between"
        >
          <h2
            id="education-title"
            className="text-3xl text-foreground sm:text-4xl"
          >
            {t("education")}
          </h2>
          <p className="text-sm leading-5 text-muted-foreground">
            {education.period}
          </p>
        </motion.div>
        <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-12">
          <motion.div
            variants={reveal}
            transition={{
              duration: reducedMotion ? 0 : 0.45,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <h3 className="font-serif text-[clamp(1.5rem,2.4vw,2rem)] leading-tight tracking-[-0.02em] text-foreground">
              {education.institution}
            </h3>
            <p className="mt-2 max-w-lg text-base leading-7 text-muted-foreground">
              {education.degree}
            </p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              <strong className="font-medium text-foreground">
                {education.scholarship.title}
              </strong>
              {": "}
              {education.scholarship.detail}
            </p>
          </motion.div>
          <dl className="border-t border-line pt-5 lg:border-t-0 lg:pt-0">
            {education.metrics.map((metric) => (
              <motion.div
                key={metric.label}
                variants={reveal}
                transition={{
                  duration: reducedMotion ? 0 : 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <dt className="text-xs leading-5 text-muted-foreground">
                  {metric.label}
                </dt>
                <dd className="mt-1 flex items-baseline gap-1 font-serif tabular-nums tracking-[-0.03em] text-foreground">
                  <span className="text-4xl leading-none">{metric.value}</span>
                  <span className="font-sans text-base tracking-normal text-muted-foreground">
                    {metric.unit}
                  </span>
                </dd>
              </motion.div>
            ))}
          </dl>
        </div>
      </motion.div>
    </section>
  );
}
