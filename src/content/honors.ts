export type Honor = {
  title: string;
  period: string;
  description: string;
  details?: { label: string; value: string }[];
};

export const honors: Honor[] = [
  {
    title: "Mexican Mathematical Olympiads",
    period: "2019 – 2025",
    description: "Three-time national medalist.",
    details: [
      { label: "Silver", value: "Friedrich Gauss" },
      { label: "Bronze", value: "ONMAPS" },
      { label: "Silver", value: "Alexander Grothendieck" },
    ],
  },
  {
    title: "Competitive Programming",
    period: "2025 – Present",
    description:
      "ICPC competitor with RamCPP (Tec de Monterrey team). Codeforces and CSES in C++.",
  },
  {
    title: "Technology Coordinator, TEC ACM",
    period: "May 2026 – Present",
    description:
      "HackMTY 2026, Latin America's largest student hackathon, 900+ participants.",
  },
  {
    title: "Academic Mentor of Excellence",
    period: "Feb 2026 – Present",
    description:
      "Tutors 50+ students per semester in calculus, linear algebra, and E&M.",
  },
];
