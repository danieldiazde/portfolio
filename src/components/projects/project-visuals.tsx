import type { Project } from "@/content/projects";

export function ProjectVisual({
  project,
  title,
}: {
  project: Project;
  title: string;
}) {
  const initials = title
    .split(" ")
    .map((word) => word[0])
    .filter(Boolean)
    .join("")
    .slice(0, 2);

  return (
    <div
      data-project={project.slug}
      className="relative flex aspect-[4/3] items-end overflow-hidden rounded-lg border border-line bg-sand p-6"
    >
      <span
        aria-hidden
        className="absolute left-6 top-5 font-serif text-5xl text-muted-foreground/40"
      >
        {initials}
      </span>
      <p className="font-serif text-2xl leading-tight tracking-tight text-foreground">
        {title}
      </p>
    </div>
  );
}
