import type { Localized } from "@/lib/content";

export type ResumeItem = {
  href: string;
  external: boolean;
  available: boolean;
  title: Localized<string>;
  description: Localized<string>;
};

export const resumes: ResumeItem[] = [
  {
    href: "/resumes/daniel-diaz-de-leon.pdf",
    external: false,
    available: true,
    title: {
      en: "Resume",
      es: "CV",
    },
    description: {
      en: "Software engineering, ML systems, and product analytics. English PDF.",
      es: "Ingeniería de software, sistemas de ML y analítica de producto. PDF en inglés.",
    },
  },
];
