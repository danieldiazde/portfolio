import type { Localized } from "@/lib/content";

export type Award = {
  slug: string;
  image: string;
  title: Localized<string>;
  description: Localized<string>;
};

export const awards: Award[] = [
  {
    slug: "mathematics-olympiads",
    image: "academic",
    title: {
      en: "Mathematics Olympiads",
      es: "Olimpiadas de Matemáticas",
    },
    description: {
      en: "Competing at the national level in Mexican mathematics olympiads from 2019 to 2025 — three-time national medalist (2nd Frederick Gauss, 3rd ONMAPS, 2nd Alexander Grothendieck). Developed the proof-based reasoning and problem-decomposition habits that still drive how I approach systems work.",
      es: "Compitiendo a nivel nacional en olimpiadas mexicanas de matemáticas de 2019 a 2025: tres veces medallista nacional (2.º en Frederick Gauss, 3.º en ONMAPS, 2.º en Alexander Grothendieck). Desarrollé el razonamiento basado en demostraciones y los hábitos de descomposición de problemas que todavía guían cómo abordo el trabajo en sistemas.",
    },
  },
  {
    slug: "highest-academic-scholarship",
    image: "scholarship",
    title: {
      en: "Highest Academic Scholarship",
      es: "Beca Académica de Excelencia",
    },
    description: {
      en: "80% tuition scholarship from Tecnológico de Monterrey, awarded in September 2024 for academic excellence and admission test performance.",
      es: "Beca del 80% en colegiatura otorgada por el Tecnológico de Monterrey en septiembre de 2024 por excelencia académica y desempeño en el examen de admisión.",
    },
  },
  {
    slug: "academic-mentor-of-excellence",
    image: "mentor",
    title: {
      en: "Academic Mentor of Excellence",
      es: "Mentor Académico de Excelencia",
    },
    description: {
      en: "Selected as MAE based on top academic standing, tutoring 50+ students per semester across foundational engineering courses including Multivariable and Vector Calculus, Linear Algebra, and Electromagnetism.",
      es: "Seleccionado como MAE por alto desempeño académico, asesorando a más de 50 estudiantes por semestre en materias fundamentales de ingeniería, incluyendo Cálculo Multivariable y Vectorial, Álgebra Lineal y Electromagnetismo.",
    },
  },
  {
    slug: "competitive-programming",
    image: "pipeline",
    title: {
      en: "Competitive Programming",
      es: "Programación Competitiva",
    },
    description: {
      en: "ICPC competitor with RamCPP, Tec de Monterrey's competitive programming team — training and competing in C++ through the CSES problem set and Codeforces contests, applying fast reasoning, precise implementation, and team coordination under contest constraints.",
      es: "Competidor de ICPC con RamCPP, el equipo de programación competitiva del Tec de Monterrey: entrenando y compitiendo en C++ con el problem set de CSES y contests de Codeforces, aplicando razonamiento rápido, implementación precisa y coordinación en equipo bajo restricciones de competencia.",
    },
  },
];
