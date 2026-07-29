"use client";

import { ArrowLeft, ArrowRight, Github } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Project } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import { pick } from "@/lib/content";
import { cn } from "@/lib/utils";
import { ProjectDrawer } from "./project-drawer";
import { ProjectVisual } from "./project-visuals";

const previewWidths = ["w-[14rem]", "w-[10rem]", "w-[7rem]"];

// Fixed-duration tween so every transition takes the same time and settles
// predictably (a spring's variable settle time makes transitions inconsistent).
const TRANSITION_SECONDS = 0.7;

const carouselTransition = {
  duration: TRANSITION_SECONDS,
  ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
};

export function ProjectShowcase({ projects }: { projects: Project[] }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("projects");
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [drawerProject, setDrawerProject] = useState<Project | null>(null);
  const isAnimatingRef = useRef(false);

  const orderedProjects = useMemo(
    () =>
      projects.length === 0
        ? []
        : Array.from({ length: projects.length }).map(
            (_, offset) => projects[(activeIndex + offset) % projects.length],
          ),
    [activeIndex, projects],
  );

  if (projects.length === 0) {
    return null;
  }

  const activeProject = projects[activeIndex];
  const activeTitle = pick(activeProject.title, locale);
  const activeDescription = pick(activeProject.previewDescription, locale);
  const visualProjects = orderedProjects.slice(0, Math.min(projects.length, 4));
  const canScroll = projects.length > 1;

  // Ignore presses while a transition is running: with a 4-card window over
  // more than 4 projects, an exiting card re-enters one step later, so an
  // interrupted transition yanks a card back mid-exit ("reintroduces itself").
  function startTransition() {
    if (isAnimatingRef.current) {
      return false;
    }
    isAnimatingRef.current = true;
    window.setTimeout(
      () => {
        isAnimatingRef.current = false;
      },
      TRANSITION_SECONDS * 1000 + 40,
    );
    return true;
  }

  function goNext() {
    if (!startTransition()) {
      return;
    }
    setDirection(1);
    setActiveIndex((index) => (index + 1) % projects.length);
  }

  function goPrevious() {
    if (!startTransition()) {
      return;
    }
    setDirection(-1);
    setActiveIndex((index) => (index - 1 + projects.length) % projects.length);
  }

  return (
    <div>
      {canScroll ? (
        <div className="mb-7 flex justify-end gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={goPrevious}
            aria-label={t("showPrevious")}
            className="h-10 w-10 rounded-md bg-[#e8e5dc] text-primary hover:bg-[#d7d2c6] hover:text-[#244f4a]"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={goNext}
            aria-label={t("showNext")}
            className="h-10 w-10 rounded-md bg-[#e8e5dc] text-primary hover:bg-[#d7d2c6] hover:text-[#244f4a]"
          >
            <ArrowRight className="h-5 w-5" />
          </Button>
        </div>
      ) : null}

      <div className="hidden min-h-[30rem] min-w-0 items-stretch gap-4 overflow-hidden lg:flex">
        <AnimatePresence initial={false} mode="popLayout">
          {visualProjects.map((project, index) => {
            const isActive = index === 0;
            const title = pick(project.title, locale);
            const previewIndex = index - 1;

            return (
              <motion.div
                key={project.slug}
                layout
                initial={{ opacity: 0, x: direction * 34, scale: 0.985 }}
                animate={{
                  x: 0,
                  opacity: 1,
                  scale: 1,
                }}
                exit={{
                  opacity: 0,
                  x: direction * -34,
                  scale: 0.985,
                }}
                transition={carouselTransition}
                style={{ zIndex: index }}
                className={cn(
                  "group shrink-0 overflow-hidden rounded-md will-change-transform",
                  isActive
                    ? "min-w-0 flex-1"
                    : previewWidths[Math.max(0, previewIndex)],
                )}
              >
                {isActive ? (
                  <button
                    type="button"
                    onClick={() => setDrawerProject(activeProject)}
                    className="group block h-full w-full rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    aria-label={t("expandLabel", { title })}
                  >
                    <ProjectVisual
                      project={project}
                      title={title}
                      variant="active"
                    />
                  </button>
                ) : (
                  <div className="h-full">
                    <ProjectVisual
                      project={project}
                      title={title}
                      variant="preview"
                    />
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <div className="min-h-[30rem] lg:hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={activeProject.slug}
            initial={{ opacity: 0, x: direction * 80, scale: 0.985 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: direction * -80, scale: 0.985 }}
            transition={carouselTransition}
            className="h-full"
          >
            <button
              type="button"
              onClick={() => setDrawerProject(activeProject)}
              className="group block h-full w-full rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              aria-label={t("expandLabel", { title: activeTitle })}
            >
              <ProjectVisual
                project={activeProject}
                title={activeTitle}
                variant="active"
              />
            </button>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="relative mt-7 min-h-[8rem] overflow-hidden border-t border-slate-200 pt-6">
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            key={activeProject.slug}
            initial={{ opacity: 0, x: direction * 80 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -80 }}
            transition={{
              duration: TRANSITION_SECONDS / 2,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between"
          >
            <div className="max-w-4xl text-xl leading-8">
              <h3 className="inline font-semibold tracking-tight text-slate-800">
                {activeTitle}.
              </h3>{" "}
              <p className="inline font-medium text-slate-500">
                {activeDescription}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                onClick={() => setDrawerProject(activeProject)}
                className="hover:translate-y-0"
              >
                {t("details")}
                <ArrowRight className="h-4 w-4" />
              </Button>
              {activeProject.githubUrl ? (
                <Button asChild variant="outline">
                  <a
                    href={activeProject.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Github className="h-4 w-4" />
                    {t("ctaGithub")}
                  </a>
                </Button>
              ) : null}
              {activeProject.liveUrl ? (
                <Button asChild variant="outline">
                  <a
                    href={activeProject.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("ctaSite")}
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </Button>
              ) : null}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <ProjectDrawer
        project={drawerProject}
        onClose={() => setDrawerProject(null)}
      />
    </div>
  );
}
