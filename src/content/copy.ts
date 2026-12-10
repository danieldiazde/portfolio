export const copy = {
  nav: {
    education: "Education",
    experience: "Experience",
    projects: "Projects",
    resume: "Resume",
    menu: "Menu",
  },
  common: {
    close: "Close",
  },
  home: {
    heroName: "Daniel Díaz de León",
    heroDescription:
      "Data Science and Mathematics student at Tec de Monterrey, building quantitative and systems software. Incoming Software Engineering Intern at Duolingo.",
  },
  projects: {
    title: "Projects",
    ctaSite: "Site",
    ctaGithub: "GitHub",
    expandLabel: "Expand {title}",
    showPrevious: "Show previous project",
    showNext: "Show next project",
    techStack: "Tech stack",
    imagesComingSoon: "Project visuals coming soon",
    dialogLabel: "Project details: {title}",
  },
  status: {
    active: "Active",
    completed: "Completed",
    private: "Private",
    "in-progress": "In Progress",
  },
  experience: {
    title: "Experience",
  },
} as const;

type Copy = typeof copy;

export function createT<N extends keyof Copy>(namespace: N) {
  return (key: keyof Copy[N] & string, vars?: Record<string, string>) => {
    let value: string = copy[namespace][key as keyof Copy[N]] as string;
    if (vars) {
      for (const [name, replacement] of Object.entries(vars)) {
        value = value.replaceAll(`{${name}}`, replacement);
      }
    }
    return value;
  };
}
