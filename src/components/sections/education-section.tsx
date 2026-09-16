"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { education } from "@/content/education";
import type { Locale } from "@/i18n/config";
import { pick } from "@/lib/content";

export function EducationSection() {
  const locale = useLocale() as Locale;
  const t = useTranslations("nav");
  const reducedMotion = useReducedMotion();
  const reveal = {
    hidden: { opacity: 0, y: 8 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <section
      id="education"
      aria-labelledby="education-title"
      className="site-container scroll-mt-24 py-6"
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
        className="relative py-7 sm:py-8"
      >
        <motion.div
          variants={reveal}
          transition={{
            duration: reducedMotion ? 0 : 0.45,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
        >
          <h2
            id="education-title"
            className="text-sm font-semibold tracking-tight text-slate-500"
          >
            {t("education")}
          </h2>
          <p className="text-xs leading-5 text-slate-500">
            {pick(education.period, locale)}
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
            <h3 className="text-[clamp(1.5rem,2.4vw,2rem)] font-semibold leading-tight tracking-[-0.035em] text-slate-900">
              {education.institution}
            </h3>
            <p className="mt-2 max-w-lg text-sm leading-6 text-slate-500">
              {pick(education.degree, locale)}
            </p>
            <p className="mt-3 text-sm font-medium leading-6 text-slate-700">
              {pick(education.scholarship, locale).split("80%")[0]}
              <strong className="font-semibold text-[#244f4a]">80%</strong>
              {pick(education.scholarship, locale).split("80%")[1]}
            </p>
          </motion.div>
          <dl className="border-t border-[#e4e0d6] pt-5 lg:border-t-0 lg:pt-0">
            {education.metrics.map((metric) => (
              <motion.div
                key={metric.label.en}
                variants={reveal}
                transition={{
                  duration: reducedMotion ? 0 : 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <dt className="text-xs leading-5 text-slate-500">
                  {pick(metric.label, locale)}
                </dt>
                <dd className="mt-1 flex items-baseline gap-1 font-medium tabular-nums tracking-[-0.045em] text-[#244f4a]">
                  <span className="text-4xl leading-none">
                    {pick(metric.value, locale)}
                  </span>
                  <span className="text-base tracking-normal text-[#5e7f78]">
                    {pick(metric.unit, locale)}
                  </span>
                </dd>
              </motion.div>
            ))}
          </dl>
        </div>
        <motion.div
          aria-hidden="true"
          variants={{ hidden: { scaleX: 0 }, visible: { scaleX: 1 } }}
          transition={{
            duration: reducedMotion ? 0 : 0.65,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="absolute inset-x-0 bottom-0 h-px origin-left bg-gradient-to-r from-[#5e7f78] via-[#c8d5cf] to-[#e4e0d6]"
        />
      </motion.div>
    </section>
  );
}
