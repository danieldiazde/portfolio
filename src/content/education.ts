export type EducationEntry = {
  institution: string;
  degree: string;
  period: string;
  location: string;
  scholarship: { title: string; detail: string };
  roles: string[];
  metrics: { value: string; unit: string; label: string }[];
};

export const education: EducationEntry = {
  institution: "Tecnológico de Monterrey",
  degree: "B.S. in Data Science and Mathematics Engineering",
  period: "Aug 2025 – Jun 2029 (expected)",
  location: "Monterrey",
  scholarship: {
    title: "Academic Excellence Scholarship",
    detail:
      "Highest merit award (80% tuition), for entrance exam and academic record.",
  },
  roles: ["Academic Mentor of Excellence", "Technology Coordinator, TEC ACM"],
  metrics: [{ value: "96.9", unit: "/100", label: "Cumulative GPA" }],
};
