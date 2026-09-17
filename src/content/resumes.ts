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
    href:
      process.env.NEXT_PUBLIC_RESUME_URL ||
      "https://drive.google.com/drive/folders/1uH2U4WqbkdrDhf4xkwYrqgUB6DNTtZT1?usp=sharing",
    external: true,
    available: true,
    title: {
      en: "Resume",
      es: "CV",
    },
    description: {
      en: "Software engineering, ML systems, and product analytics. View my resume on Google Drive.",
      es: "Ingeniería de software, sistemas de ML y analítica de producto. Consulta mi CV en Google Drive.",
    },
  },
];
