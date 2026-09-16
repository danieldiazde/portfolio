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
      en: "Jun 2026 - Present",
      es: "Jun 2026 - Actual",
    },
    title: {
      en: "Product Analytics Intern → Junior Product Analyst",
      es: "Becario de Analítica de Producto → Analista de Producto Jr.",
    },
    organization: {
      en: "Banco Plata · Investments · Part-time, remote",
      es: "Banco Plata · Inversiones · Medio tiempo, remoto",
    },
    description: {
      en: "Shipped a dbt and Airflow pipeline tracing large investment withdrawals to destination banks through SPEI records, with severity-tiered Slack alerts. Incremental models and retuned thresholds cut quarterly alert volume by 80% to 56 actionable cases. Deployed a Streamlit dashboard to Kubernetes across dev, stable, and production, with SSO for two stakeholder teams. Built a Snowflake churn pipeline with 43 features across 5.2M weekly user snapshots; XGBoost reached 25× lift in the top risk percentile on a three-month out-of-time holdout.",
      es: "Llevé a producción un pipeline de dbt y Airflow que rastrea retiros grandes hasta el banco destino mediante registros SPEI y envía alertas por severidad a Slack. Los modelos incrementales y nuevos umbrales redujeron las alertas trimestrales un 80%, a 56 casos accionables. Desplegué un dashboard de Streamlit en Kubernetes en dev, stable y producción, con SSO para dos equipos. Construí un pipeline de churn en Snowflake con 43 variables sobre 5.2M de snapshots semanales; XGBoost logró un lift de 25× en el percentil de mayor riesgo en una evaluación temporal de tres meses.",
    },
  },
  {
    period: {
      en: "May 2026 - Present",
      es: "May 2026 - Actual",
    },
    title: {
      en: "Technology Coordinator",
      es: "Coordinador de Tecnología",
    },
    organization: {
      en: "HackMTY 2026 · ACM Student Chapter",
      es: "HackMTY 2026 · Capítulo Estudiantil ACM",
    },
    description: {
      en: "Coordinate the technology team for HackMTY 2026, a student hackathon with 900+ participants. Work spans the React Native and web platform for applications, check-in, team formation, and event scheduling.",
      es: "Coordino el equipo de tecnología de HackMTY 2026, un hackathon estudiantil con más de 900 participantes. El trabajo abarca la plataforma web y React Native para postulaciones, registro, formación de equipos y agenda.",
    },
  },
  {
    period: {
      en: "2025 - Present",
      es: "2025 - Actual",
    },
    title: {
      en: "Competitive Programming Member",
      es: "Miembro de equipo de programación competitiva",
    },
    organization: {
      en: "TEC - RamCPP",
      es: "TEC - RamCPP",
    },
    description: {
      en: "Training weekly in algorithms, data structures, and contest problem solving through RamCPP, applying fast reasoning, precise implementation, and team coordination in ICPC-style sessions.",
      es: "Entrenando semanalmente en algoritmos, estructuras de datos y resolución de problemas de competencia con RamCPP, aplicando razonamiento rápido, implementación precisa y coordinación en equipo en sesiones estilo ICPC.",
    },
  },
  {
    period: {
      en: "February 2026 - Current",
      es: "Febrero 2026 - Actual",
    },
    title: {
      en: "Academic Mentor of Excellence",
      es: "Mentor académico de excelencia",
    },
    organization: {
      en: "MAE",
      es: "MAE",
    },
    description: {
      en: "Selected as MAE based on top academic standing, tutoring 50+ students per semester across foundational engineering courses including Multivariable and Vector Calculus, Linear Algebra, and Electromagnetism.",
      es: "Seleccionado como MAE por alto desempeño académico, asesorando a más de 50 estudiantes por semestre en materias fundamentales de ingeniería, incluyendo Cálculo Multivariable y Vectorial, Álgebra Lineal y Electromagnetismo.",
    },
  },
  {
    period: {
      en: "2019 - 2025",
      es: "2019 - 2025",
    },
    title: {
      en: "Mathematics Olympiads Competitor",
      es: "Competidor en Olimpiadas de Matemáticas",
    },
    organization: {
      en: "ONMAPS, OMMEB, Frederick Gauss, Alexander Grothendieck",
      es: "ONMAPS, OMMEB, Frederick Gauss, Alexander Grothendieck",
    },
    description: {
      en: "Competing at the national level in Mexican mathematics olympiads — 3× National Top-3 medalist (2nd Frederick Gauss, 3rd ONMAPS, 2nd Alexander Grothendieck). Developed the proof-based reasoning and problem-decomposition habits that still drive how I approach systems work.",
      es: "Compitiendo a nivel nacional en olimpiadas mexicanas de matemáticas: 3 veces medallista nacional Top 3 (2.º en Frederick Gauss, 3.º en ONMAPS, 2.º en Alexander Grothendieck). Desarrollé el razonamiento basado en demostraciones y los hábitos de descomposición de problemas que todavía guían cómo abordo el trabajo en sistemas.",
    },
  },
];
