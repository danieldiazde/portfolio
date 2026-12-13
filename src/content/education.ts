import type { PhotoId } from "./credits";

export type EducationEntry = {
  institution: string;
  degree: string;
  period: string;
  location: string;
  scholarship: { title: string; detail: string };
  roles: string[];
  metrics: { value: string; unit: string; label: string }[];
};

/** What the Education section shows on the home page. */
export const educationShowcase = {
  /** Swap `kind: "image"` for `{ kind: "video", src, poster }` to use the real clip. */
  media: {
    kind: "image",
    src: "/images/education/tec-rectoria.jpg",
    poster: "/images/education/tec-rectoria.jpg",
    credit: "tec-rectoria",
  } as
    | { kind: "image"; src: string; poster?: string; credit?: PhotoId }
    | { kind: "video"; src: string; poster: string; credit?: PhotoId },
  school: "Tec de Monterrey",
  years: "2025 – 2029",
  facts: [
    { value: "B.S.", label: "Data Science & Mathematics Engineering" },
    { value: "96.9", label: "GPA out of 100" },
    { value: "80%", label: "Academic Excellence Scholarship" },
  ],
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
