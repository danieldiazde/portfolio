export type ResumeItem = {
  href: string;
};

export const resumes: ResumeItem[] = [
  {
    href:
      process.env.NEXT_PUBLIC_RESUME_URL ||
      "https://drive.google.com/drive/folders/1uH2U4WqbkdrDhf4xkwYrqgUB6DNTtZT1?usp=sharing",
  },
];
