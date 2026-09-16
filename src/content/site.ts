export const site = {
  url: (
    process.env.NEXT_PUBLIC_SITE_URL || "https://danieldiazdeleon.vercel.app"
  ).replace(/\/$/, ""),
  name: {
    en: "Daniel Diaz de Leon Morales",
    es: "Daniel Díaz de León Morales",
  },
  location: "Monterrey, México",
  githubUsername: process.env.NEXT_PUBLIC_GITHUB_USERNAME || "danieldiazde",
  title: {
    en: "Daniel Diaz de Leon Morales | Software Engineering & ML",
    es: "Daniel Díaz de León Morales | Ingeniería de Software y ML",
  },
  description:
    "Daniel Diaz de Leon Morales builds software products, ML systems, and data pipelines. Data Science and Mathematics student at Tecnológico de Monterrey and Junior Product Analyst at Banco Plata.",
  descriptionEs:
    "Daniel Díaz de León Morales desarrolla software, sistemas de ML y pipelines de datos. Estudiante de Ciencia de Datos y Matemáticas en el Tecnológico de Monterrey y Analista de Producto Jr. en Banco Plata.",
};

export function getDisplayName(locale: "en" | "es") {
  return site.name[locale];
}
