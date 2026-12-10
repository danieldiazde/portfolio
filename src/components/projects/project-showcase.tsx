"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { createT } from "@/content/copy";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Project } from "@/content/projects";
import { Button } from "@/components/ui/button";
import { ProjectDrawer } from "./project-drawer";
import { ProjectVisual } from "./project-visuals";

function CtaArrowIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="M15 12H5"
        pathLength={1}
        strokeDasharray="1"
        strokeDashoffset={1}
        className="transition-[stroke-dashoffset] duration-300 ease-out group-hover:[stroke-dashoffset:0]"
      />
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

function ProjectCtaLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-0.5 text-sm font-medium text-primary transition-colors duration-300 ease-out group-hover:text-teal-dark"
    >
      {label}
      <span className="inline-flex h-4 w-4 items-center justify-center transition-transform duration-300 ease-out group-hover:translate-x-1">
        <CtaArrowIcon />
      </span>
    </a>
  );
}

export function ProjectShowcase({ projects }: { projects: Project[] }) {
  const t = createT("projects");
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const updateEdges = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateEdges();
    const el = scrollerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateEdges]);

  function scrollByCard(direction: 1 | -1) {
    const el = scrollerRef.current;
    const card = el?.querySelector("article");
    if (!el || !card) return;
    el.scrollBy({
      left: direction * (card.getBoundingClientRect().width + 20),
      behavior: "smooth",
    });
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-end gap-2">
        <Button
          variant="outline"
          size="icon"
          onClick={() => scrollByCard(-1)}
          disabled={!canPrev}
          aria-label={t("showPrevious")}
          className="h-10 w-10"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={() => scrollByCard(1)}
          disabled={!canNext}
          aria-label={t("showNext")}
          className="h-10 w-10"
        >
          <ArrowRight className="h-5 w-5" />
        </Button>
      </div>
      <div
        ref={scrollerRef}
        onScroll={updateEdges}
        className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain scroll-smooth"
      >
        {projects.map((project) => {
          const title = project.title;

          return (
            <article
              key={project.slug}
              className="group w-[82%] shrink-0 snap-start sm:w-[calc(50%-0.625rem)] lg:w-[calc((100%-2.5rem)/3)]"
            >
              <button
                type="button"
                onClick={() => setActiveProject(project)}
                aria-label={t("expandLabel", { title })}
                className="block w-full rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <ProjectVisual project={project} title={title} />
                <p className="mt-5 min-h-[84px] text-base leading-7 text-muted-foreground">
                  {project.previewDescription}
                </p>
              </button>
              <div className="mt-4 flex items-center justify-start gap-5">
                {project.githubUrl ? (
                  <ProjectCtaLink
                    href={project.githubUrl}
                    label={t("ctaGithub")}
                  />
                ) : null}
                {project.liveUrl ? (
                  <ProjectCtaLink href={project.liveUrl} label={t("ctaSite")} />
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
      <ProjectDrawer
        project={activeProject}
        onClose={() => setActiveProject(null)}
      />
    </div>
  );
}
