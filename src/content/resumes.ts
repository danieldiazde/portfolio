export type ResumeItem = {
  href: string;
  external: boolean;
  available: boolean;
  title: string;
  description: string;
};

export const resumes: ResumeItem[] = [
  {
    href:
      process.env.NEXT_PUBLIC_RESUME_URL ||
      "https://drive.google.com/drive/folders/1uH2U4WqbkdrDhf4xkwYrqgUB6DNTtZT1?usp=sharing",
    external: true,
    available: true,
    title: "Resume",
    description:
      "Quantitative and systems software, data engineering, and applied mathematics. View my resume on Google Drive.",
  },
];
