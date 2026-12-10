export const site = {
  url: (
    process.env.NEXT_PUBLIC_SITE_URL || "https://danieldiazdeleon.vercel.app"
  ).replace(/\/$/, ""),
  name: "Daniel Diaz de Leon Morales",
  location: "Monterrey, México",
  githubUsername: process.env.NEXT_PUBLIC_GITHUB_USERNAME || "danieldiazde",
  title: "Daniel Diaz de Leon Morales | Quantitative & Systems Software",
  description:
    "Daniel Diaz de Leon Morales is a Data Science and Mathematics Engineering student at Tecnológico de Monterrey and incoming Software Engineering Intern at Duolingo, building quantitative and systems software.",
};
