import type { Localized } from "@/lib/content";

export const education: {
  institution: string;
  degree: Localized<string>;
  period: Localized<string>;
  scholarship: Localized<string>;
  metrics: {
    value: Localized<string>;
    unit: Localized<string>;
    label: Localized<string>;
  }[];
} = {
  institution: "Tecnológico de Monterrey",
  degree: {
    en: "B.S. in Data Science and Mathematics Engineering",
    es: "Ingeniería en Ciencia de Datos y Matemáticas",
  },
  period: {
    en: "Aug 2025 – Jun 2029",
    es: "Ago 2025 – Jun 2029",
  },
  scholarship: { en: "80% merit scholarship", es: "Beca académica del 80%" },
  metrics: [
    {
      value: { en: "≈3.9", es: "96.9" },
      unit: { en: "/4.0", es: "/100" },
      label: { en: "GPA", es: "Promedio" },
    },
  ],
};
