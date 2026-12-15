import type { PhotoId } from "./credits";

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
