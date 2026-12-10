import { createT } from "@/content/copy";
import { ProjectShowcase } from "@/components/projects/project-showcase";
import { getShowcaseProjects } from "@/content/projects";
import { Section } from "./section";

export function FeaturedProjects() {
  const t = createT("projects");

  return (
    <Section
      id="projects"
      className="site-container scroll-mt-20 py-16 sm:py-20"
    >
      <div className="mb-8 max-w-3xl">
        <h2 className="text-3xl text-foreground sm:text-4xl">{t("title")}</h2>
      </div>
      <ProjectShowcase projects={getShowcaseProjects()} />
    </Section>
  );
}
