import type { Localized } from "@/lib/content";

export type ExperienceItem = {
  period: Localized<string>;
  title: Localized<string>;
  organization: Localized<string>;
  description: Localized<string>;
};

export const experienceItems: ExperienceItem[] = [
  {
    period: {
      en: "Current",
      es: "Actual",
    },
    title: {
      en: "Data Science and Mathematics student",
      es: "Estudiante de Ciencia de Datos y Matemáticas",
    },
    organization: {
      en: "Tecnológico de Monterrey",
      es: "Tecnológico de Monterrey",
    },
    description: {
      en: "Studying Data Science and Mathematics at Tec de Monterrey (GPA 96.9/100, expected 2029). Focused on the intersection of ML systems and applied math — building things that ship rather than sitting in notebooks.",
      es: "Estudiante de Ciencia de Datos y Matemáticas en el Tec de Monterrey (promedio 96.9/100, graduación esperada en 2029). Enfocado en la intersección entre sistemas de ML y matemática aplicada: construir cosas que lleguen a producción, no que se queden en notebooks.",
    },
  },
  {
    period: {
      en: "June 2026 - Current",
      es: "Junio 2026 - Actual",
    },
    title: {
      en: "Product Analytics Intern → Junior Product Analyst",
      es: "Becario de Analítica de Producto → Analista de Producto Jr.",
    },
    organization: {
      en: "Banco Plata — Investments",
      es: "Banco Plata — Inversiones",
    },
    description: {
      en: "Shipped a production dbt and Airflow pipeline that detects large investment withdrawals, attributes each to its destination bank from SPEI records, and routes severity-tiered alerts to Slack — rewritten to run incrementally, cutting alert volume from 300+ to 56 per quarter. Also built and shipped the XGBoost churn model that ranks at-risk accounts at 25× baseline in the top risk percentile.",
      es: "Llevé a producción un pipeline de dbt y Airflow que detecta retiros grandes de inversión, atribuye cada uno a su banco destino a partir de registros SPEI y envía alertas por severidad a Slack — reescrito para correr de forma incremental, reduciendo el volumen de alertas de más de 300 a 56 por trimestre. También construí y puse en producción el modelo de churn en XGBoost que identifica cuentas en riesgo con 25× el baseline en el percentil superior.",
    },
  },
  {
    period: {
      en: "May 2026 - Current",
      es: "Mayo 2026 - Actual",
    },
    title: {
      en: "Technology Coordinator",
      es: "Coordinador de Tecnología",
    },
    organization: {
      en: "TEC Association for Computing Machinery (ACM)",
      es: "TEC Association for Computing Machinery (ACM)",
    },
    description: {
      en: "Building the React Native + web platform that powers HackMTY 2026 — applications, check-in, team formation, and event scheduling for Latin America's largest student hackathon (900+ participants, 1,500+ applicants).",
      es: "Construyendo la plataforma en React Native y web que impulsa HackMTY 2026: aplicaciones, check-in, formación de equipos y agenda del evento para el hackathon estudiantil más grande de América Latina (900+ participantes, 1,500+ postulantes).",
    },
  },
];
