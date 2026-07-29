"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import type { AwardItem } from "./award-showcase";
import { getAwardGradient, getAwardInitials } from "./award-visual";

const backdropMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.25, ease: "easeOut" },
} as const;

const sheetMotion = {
  initial: { opacity: 0, y: "100%" },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: "100%" },
  transition: { type: "spring", stiffness: 220, damping: 32, mass: 0.95 },
} as const;

const visualMotion = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, delay: 0.12, ease: "easeOut" },
} as const;

export function AwardDrawer({
  item,
  onClose,
}: {
  item: AwardItem | null;
  onClose: () => void;
}) {
  const t = useTranslations("awards");
  const tCommon = useTranslations("common");

  useEffect(() => {
    if (!item) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [item, onClose]);

  return (
    <AnimatePresence>
      {item ? (
        <div className="fixed inset-0 z-50">
          <motion.button
            type="button"
            aria-label={tCommon("close")}
            onClick={onClose}
            {...backdropMotion}
            className="absolute inset-0 cursor-default bg-slate-950/35 backdrop-blur-[2px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t("dialogLabel", { title: item.title })}
            {...sheetMotion}
            style={{ width: "min(88vw, 1180px)" }}
            className="no-scrollbar absolute bottom-0 left-0 right-0 mx-auto max-h-[86vh] overflow-y-auto overflow-x-hidden rounded-t-[1.75rem] bg-white shadow-2xl shadow-slate-950/25"
          >
            <div className="relative px-6 py-10 sm:px-12 sm:py-12 lg:px-14">
              <button
                type="button"
                onClick={onClose}
                aria-label={tCommon("close")}
                className="absolute right-5 top-5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#d7d2c6] bg-[#f3f1ea] text-[#244f4a] transition-colors duration-200 ease-out hover:bg-[#e8e5dc] hover:text-[#1b3d39] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:right-7 sm:top-7"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="grid min-w-0 gap-10 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] xl:gap-14">
                <div className="min-w-0 pr-12 pt-6 sm:pr-16 sm:pt-8 xl:pr-0">
                  <h2 className="max-w-2xl break-words text-3xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-4xl">
                    {item.title}
                  </h2>
                  <p className="mt-5 max-w-2xl break-words text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
                    {item.description}
                  </p>
                </div>

                <motion.div
                  aria-hidden="true"
                  {...visualMotion}
                  className={cn(
                    "relative min-h-[260px] overflow-hidden rounded-lg bg-gradient-to-br shadow-lg shadow-slate-950/[0.08]",
                    getAwardGradient(item.image),
                  )}
                >
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.055)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.055)_1px,transparent_1px)] bg-[size:32px_32px] opacity-60" />
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(94,127,120,0.34),transparent_34%),radial-gradient(circle_at_50%_95%,rgba(200,194,179,0.3),transparent_42%)]" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex h-32 w-32 items-center justify-center rounded-[2rem] border border-white/20 bg-white/10 text-5xl font-semibold text-white shadow-[0_24px_80px_rgba(0,0,0,0.28)] backdrop-blur-sm">
                      {getAwardInitials(item.title)}
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
