import type { Localized } from "@/lib/content";

export type ProjectCategory =
  | "ai-ml"
  | "software"
  | "data"
  | "research"
  | "hackathon"
  | "robotics";

export type ProjectStatus = "active" | "completed" | "private" | "in-progress";
export type ProjectImageLayout = "one" | "two" | "three";

export const PROJECT_PREVIEW_DESCRIPTION_MAX_LENGTH = 76;
export const PROJECT_SHORT_DESCRIPTION_MAX_LENGTH = 180;
export const PROJECT_TECH_STACK_LIMIT = 6;
export const PROJECT_DRAWER_IMAGE_LIMIT = 3;
export const PROJECT_HIGHLIGHT_LIMIT = 3;
export const PROJECT_HIGHLIGHT_MAX_LENGTH = 240;

export type ProjectImage = {
  id: string;
  label: Localized<string>;
  src?: string;
  width?: number;
  height?: number;
};

export type Project = {
  slug: string;
  category: ProjectCategory;
  featured: boolean;
  status: ProjectStatus;
  techStack: string[];
  image: string;
  githubUrl?: string;
  liveUrl?: string;
  title: Localized<string>;
  previewDescription: Localized<string>;
  shortDescription: Localized<string>;
  highlights?: Localized<string>[];
  imageLayout: ProjectImageLayout;
  images: ProjectImage[];
};

function assertLocalizedLength(
  project: Project,
  field: "previewDescription" | "shortDescription",
  maxLength: number,
) {
  for (const locale of ["en", "es"] as const) {
    const value = project[field][locale];

    if (value.length > maxLength) {
      throw new Error(
        `${project.slug}.${field}.${locale} must be ${maxLength} characters or fewer. Current length: ${value.length}.`,
      );
    }
  }
}

function defineProject(project: Project): Project {
  assertLocalizedLength(
    project,
    "previewDescription",
    PROJECT_PREVIEW_DESCRIPTION_MAX_LENGTH,
  );
  assertLocalizedLength(
    project,
    "shortDescription",
    PROJECT_SHORT_DESCRIPTION_MAX_LENGTH,
  );

  if (project.highlights) {
    if (project.highlights.length > PROJECT_HIGHLIGHT_LIMIT) {
      throw new Error(
        `${project.slug}.highlights must include ${PROJECT_HIGHLIGHT_LIMIT} items or fewer.`,
      );
    }

    project.highlights.forEach((highlight, index) => {
      for (const locale of ["en", "es"] as const) {
        const value = highlight[locale];

        if (value.length > PROJECT_HIGHLIGHT_MAX_LENGTH) {
          throw new Error(
            `${project.slug}.highlights[${index}].${locale} must be ${PROJECT_HIGHLIGHT_MAX_LENGTH} characters or fewer. Current length: ${value.length}.`,
          );
        }
      }
    });
  }

  if (project.techStack.length > PROJECT_TECH_STACK_LIMIT) {
    throw new Error(
      `${project.slug}.techStack must include ${PROJECT_TECH_STACK_LIMIT} items or fewer.`,
    );
  }

  if (project.images.length > PROJECT_DRAWER_IMAGE_LIMIT) {
    throw new Error(
      `${project.slug}.images must include ${PROJECT_DRAWER_IMAGE_LIMIT} items or fewer.`,
    );
  }

  const expectedLayoutByImageCount: Record<number, ProjectImageLayout> = {
    1: "one",
    2: "two",
    3: "three",
  };
  const expectedLayout = expectedLayoutByImageCount[project.images.length];

  if (!expectedLayout || project.imageLayout !== expectedLayout) {
    throw new Error(
      `${project.slug}.imageLayout must be "${expectedLayout}" for ${project.images.length} image(s).`,
    );
  }

  return project;
}

export const projects: Project[] = [
  defineProject({
    slug: "irongrad",
    category: "ai-ml",
    featured: true,
    status: "active",
    techStack: ["C++20", "CMake", "GitHub Actions", "ASan / UBSan"],
    image: "autograd",
    githubUrl: "https://github.com/danieldiazde/irongrad",
    title: {
      en: "Irongrad",
      es: "Irongrad",
    },
    previewDescription: {
      en: "A from-scratch deep learning framework with reverse-mode autograd.",
      es: "Un framework de deep learning con autograd en modo reverso.",
    },
    shortDescription: {
      en: "A C++20 neural network library built from scratch: tensors, reverse-mode autodiff, composable layers, and Nesterov SGD, verified with numerical gradient checks and sanitizers.",
      es: "Una biblioteca de redes neuronales en C++20: tensores, autodiff reverso, capas componibles y SGD con Nesterov, verificados con gradientes numéricos y sanitizadores.",
    },
    highlights: [
      {
        en: "Correct gradient accumulation across branching and repeated-use graphs, with Linear, ReLU, and Sequential layers and an end-to-end XOR training example.",
        es: "Acumulación correcta de gradientes en grafos ramificados y valores reutilizados; capas Linear, ReLU y Sequential, y entrenamiento de XOR de principio a fin.",
      },
      {
        en: "17 tests, including five finite-difference gradient checks. CI runs the C++ suite, sanitizers, XOR demo, and benchmarks.",
        es: "17 pruebas, incluidas cinco verificaciones de gradientes por diferencias finitas. CI ejecuta las pruebas de C++, sanitizadores, la demo XOR y benchmarks.",
      },
      {
        en: "Compared three matmul strategies: row-major loop reordering reached 3.76× over naive at 1024×1024 on the benchmark machine; 32×32 cache blocking did not win.",
        es: "Comparé tres estrategias de matmul: reordenar los bucles logró 3.76× frente al método ingenuo a 1024×1024 en el equipo medido; los bloques de 32×32 no ganaron.",
      },
    ],
    imageLayout: "one",
    images: [
      {
        id: "cpp-xor-demo",
        label: {
          en: "C++ XOR model and actual training output",
          es: "Modelo XOR en C++ y salida real del entrenamiento",
        },
        src: "/images/projects/irongrad-xor.png",
        width: 1800,
        height: 760,
      },
    ],
  }),
  defineProject({
    slug: "archer",
    category: "data",
    featured: true,
    status: "completed",
    techStack: [
      "Python",
      "Pandas",
      "NumPy",
      "statsmodels",
      "Parquet",
      "pytest",
    ],
    image: "finance",
    githubUrl: "https://github.com/danieldiazde/archer",
    title: {
      en: "Archer",
      es: "Archer",
    },
    previewDescription: {
      en: "A reproducible market data and volatility forecasting platform.",
      es: "Plataforma reproducible de datos de mercado y pronóstico de volatilidad.",
    },
    shortDescription: {
      en: "S&P 500 volatility research with leakage-safe walk-forward evaluation. HAR reduced mean QLIKE loss by 25.7% across 3,129 out-of-sample forecasts versus a naive baseline.",
      es: "Investigación reproducible de volatilidad del S&P 500 sin fuga de datos. HAR redujo la pérdida QLIKE media un 25.7% frente al modelo base en 3,129 pronósticos fuera de muestra.",
    },
    highlights: [
      {
        en: "Immutable Parquet snapshots and SHA-256 manifests tie research inputs and outputs to a Git commit for reproducibility.",
        es: "Snapshots inmutables en Parquet y manifiestos SHA-256 vinculan entradas y resultados a un commit de Git para reproducir cada experimento.",
      },
      {
        en: "Provider fallback and eight data-quality gates flag invalid observations instead of silently discarding them; 103 tests and Ruff run in CI.",
        es: "Fuentes alternativas y ocho controles de calidad marcan observaciones inválidas sin descartarlas silenciosamente; CI ejecuta 103 pruebas y Ruff.",
      },
      {
        en: "Compared HAR, GARCH, VIX-implied, and trailing-month forecasts over 2014–2026 using purged expanding windows. Results measure forecast accuracy, not trading returns.",
        es: "Comparé HAR, GARCH, VIX implícito y promedio móvil en 2014–2026 con ventanas expansivas purgadas. Los resultados miden precisión de pronóstico, no rendimientos de inversión.",
      },
    ],
    imageLayout: "two",
    images: [
      {
        id: "forecasts",
        label: {
          en: "Out-of-sample volatility forecasts versus realized volatility, 2014–2026",
          es: "Pronósticos de volatilidad fuera de muestra frente a volatilidad realizada, 2014–2026",
        },
        src: "/images/projects/archer-forecasts.png",
        width: 2380,
        height: 1178,
      },
      {
        id: "vix-spread",
        label: {
          en: "VIX-implied minus realized variance",
          es: "Diferencia entre varianza implícita del VIX y varianza realizada",
        },
        src: "/images/projects/archer-vix-spread.png",
        width: 2379,
        height: 1178,
      },
    ],
  }),
  defineProject({
    slug: "sap-threat-detector",
    category: "ai-ml",
    featured: false,
    status: "completed",
    techStack: [
      "scikit-learn",
      "FastAPI",
      "SAP BTP",
      "SAP HANA Cloud",
      "Streamlit",
      "Claude API",
    ],
    image: "pipeline",
    githubUrl: "https://github.com/danieldiazde/sap-threat-detector",
    title: {
      en: "SAP Threat Detector",
      es: "SAP Threat Detector",
    },
    previewDescription: {
      en: "A real-time SAP security operations center with anomaly detection.",
      es: "Un SOC en tiempo real para SAP con detección de anomalías.",
    },
    shortDescription: {
      en: "A real-time SOC with a Streamlit dashboard that scores live SAP security logs via Isolation Forest and a Claude-powered triage agent. TEC × SAP Hackathon semifinalist.",
      es: "Un SOC en tiempo real con dashboard en Streamlit que evalúa logs de SAP con Isolation Forest y un agente de Claude para triaje. Semifinalista, Hackathon TEC × SAP.",
    },
    highlights: [
      {
        en: "An asynchronous FastAPI pipeline ingests SAP security logs, scores per-IP behavior, and sends HMAC-signed incident webhooks from SAP BTP.",
        es: "Un pipeline asíncrono en FastAPI ingiere logs de seguridad de SAP, evalúa comportamiento por IP y envía webhooks de incidentes firmados con HMAC desde SAP BTP.",
      },
      {
        en: "SAP HANA Cloud stores the detection history; the Streamlit dashboard and read-only Claude agent support incident triage.",
        es: "SAP HANA Cloud almacena el historial; el dashboard de Streamlit y el agente de Claude con acceso de solo lectura apoyan el análisis de incidentes.",
      },
    ],
    imageLayout: "two",
    images: [
      {
        id: "architecture",
        label: { en: "Architecture Diagram", es: "Diagrama de Arquitectura" },
        src: "/images/projects/sap-architecture-diagram.png",
        width: 2558,
        height: 1180,
      },
      {
        id: "dashboard",
        label: { en: "Claude SOC dashboard", es: "Dashboard SOC de Claude" },
        src: "/images/projects/dashboard-sap-threat-detector.png",
        width: 1906,
        height: 1742,
      },
    ],
  }),
  defineProject({
    slug: "stelle",
    category: "ai-ml",
    featured: false,
    status: "in-progress",
    techStack: [
      "Next.js",
      "FastAPI",
      "PostgreSQL",
      "OpenAI",
      "SQLAlchemy",
      "TypeScript",
    ],
    image: "recruiting",
    title: {
      en: "Stelle",
      es: "Stelle",
    },
    previewDescription: {
      en: "An AI job application tracker with LLM-powered fit analysis.",
      es: "Un tracker de aplicaciones con análisis de fit potenciado por LLM.",
    },
    shortDescription: {
      en: "A full-stack application tracker with AI-powered job fit analysis, job and event discovery, and a hiring pipeline with career tasks. In development.",
      es: "Un gestor de postulaciones con análisis de compatibilidad mediante IA, búsqueda de empleos y eventos, y seguimiento del proceso con tareas de carrera. En desarrollo.",
    },
    imageLayout: "two",
    images: [
      {
        id: "fit-analyzer",
        label: {
          en: "Job fit analyzer with demonstration data",
          es: "Analizador de compatibilidad con datos de ejemplo",
        },
        src: "/images/projects/stelle-fit.png",
        width: 1600,
        height: 1000,
      },
      {
        id: "tracker",
        label: {
          en: "Application tracker with demonstration data",
          es: "Seguimiento de postulaciones con datos de ejemplo",
        },
        src: "/images/projects/stelle-tracker.png",
        width: 1600,
        height: 1000,
      },
    ],
  }),
  defineProject({
    slug: "teccoach",
    category: "hackathon",
    featured: true,
    status: "completed",
    techStack: [
      "Next.js",
      "TypeScript",
      "Gemini API",
      "Google Calendar",
      "Supabase",
    ],
    liveUrl: "https://teccoach.vercel.app/dashboard?demo=1",
    githubUrl: "https://github.com/danieldiazde/gemini-hackdays",
    image: "academic",
    title: {
      en: "TecCoach",
      es: "TecCoach",
    },
    previewDescription: {
      en: "A Gemini-powered academic coach that suggests weekly study priorities.",
      es: "Un coach académico con Gemini que sugiere prioridades semanales.",
    },
    shortDescription: {
      en: "A Gemini-powered academic coach for Tec students that turns course context into weekly priorities and suggested Google Calendar study blocks.",
      es: "Un coach académico con Gemini para estudiantes del Tec que convierte el contexto de cursos en prioridades semanales y bloques de estudio en Calendar.",
    },
    highlights: [
      {
        en: "Combines course context, Canvas deadlines, and Google Calendar events into structured weekly study recommendations.",
        es: "Combina el contexto de cursos, fechas de Canvas y eventos de Google Calendar en recomendaciones semanales de estudio.",
      },
      {
        en: "Students approve suggested study blocks before they are added to Google Calendar. Supabase handles authentication and user-owned data.",
        es: "Los estudiantes aprueban los bloques sugeridos antes de agregarlos a Google Calendar. Supabase gestiona autenticación y datos de cada usuario.",
      },
      {
        en: "A public demo lets visitors explore the product with sample data and no calendar writes.",
        es: "Una demo pública permite explorar el producto con datos de ejemplo y sin escribir en calendarios.",
      },
    ],
    imageLayout: "two",
    images: [
      {
        id: "study-dashboard",
        label: {
          en: "Weekly study priorities dashboard",
          es: "Dashboard de prioridades semanales de estudio",
        },
        src: "/images/projects/teccoach-preview.png",
        width: 1600,
        height: 1000,
      },
      {
        id: "study-calendar",
        label: {
          en: "Study planning and calendar",
          es: "Planificación de estudio y calendario",
        },
        src: "/images/projects/teccoach-entering.png",
        width: 1600,
        height: 1000,
      },
    ],
  }),
  defineProject({
    slug: "pong-rl-agent",
    category: "ai-ml",
    featured: false,
    status: "completed",
    techStack: ["Python", "Pygame", "NumPy"],
    githubUrl: "https://github.com/danieldiazde/pong-ai",
    image: "pong",
    title: {
      en: "Pong RL Agent",
      es: "Agente RL de Pong",
    },
    previewDescription: {
      en: "A Pong agent trained from scratch with tabular Q-learning.",
      es: "Un agente de Pong entrenado con Q-learning tabular desde cero.",
    },
    shortDescription: {
      en: "A reinforcement learning Pong agent with a custom Gym-compatible Pygame environment (rigid-body physics) and a tabular Q-learning agent using epsilon-greedy exploration.",
      es: "Un agente de RL para Pong con un entorno Pygame compatible con Gym (física de cuerpo rígido) y un agente Q-learning tabular con exploración epsilon-greedy.",
    },
    imageLayout: "one",
    images: [
      {
        id: "agent",
        label: { en: "RL gameplay loop", es: "Loop de juego RL" },
        src: "/images/projects/pong-rl-agent.png",
        width: 2560,
        height: 930,
      },
    ],
  }),
  defineProject({
    slug: "fledge",
    category: "software",
    featured: true,
    status: "in-progress",
    techStack: ["Swift", "SwiftUI", "SwiftData", "UserDefaults", "Xcode"],
    image: "academic",
    githubUrl: "https://github.com/danieldiazde/fledge",
    title: { en: "Fledge", es: "Fledge" },
    previewDescription: {
      en: "An iOS companion for building a life in a new city, one mission at a time.",
      es: "Una app iOS para adaptarte a una nueva ciudad, una misión a la vez.",
    },
    shortDescription: {
      en: "A SwiftUI app that turns settling into a new city into a four-week journey, with 36 missions, mood-aware guidance, saved progress, and XP rewards. In development.",
      es: "Una app en SwiftUI para adaptarte a una nueva ciudad en cuatro semanas, con 36 misiones, orientación según tu ánimo, progreso guardado y recompensas de XP. En desarrollo.",
    },
    highlights: [
      {
        en: "Personalized onboarding surfaces missions around city life, everyday independence, and personal growth.",
        es: "El onboarding personalizado prioriza misiones sobre la ciudad, independencia cotidiana y crecimiento personal.",
      },
      {
        en: "Guidance adapts to how the user feels, while mission steps and prerequisites make progress tangible.",
        es: "La orientación se adapta al ánimo del usuario; los pasos y prerrequisitos de cada misión hacen tangible el progreso.",
      },
      {
        en: "SwiftData models and local persistence support mission progress; XP and a constellation visualize completed milestones. In development.",
        es: "Modelos en SwiftData y persistencia local guardan el progreso; XP y una constelación visualizan los logros. En desarrollo.",
      },
    ],
    imageLayout: "three",
    images: [
      {
        id: "dashboard",
        label: {
          en: "Fledge mission dashboard with demonstration data",
          es: "Dashboard de misiones de Fledge con datos de ejemplo",
        },
        src: "/images/projects/fledge-dashboard.png",
        width: 1206,
        height: 2622,
      },
      {
        id: "mission",
        label: {
          en: "Fledge mission guidance",
          es: "Orientación de una misión de Fledge",
        },
        src: "/images/projects/fledge-mission.png",
        width: 1206,
        height: 2622,
      },
      {
        id: "progress",
        label: {
          en: "Fledge progress constellation with demonstration data",
          es: "Constelación de progreso de Fledge con datos de ejemplo",
        },
        src: "/images/projects/fledge-progress.png",
        width: 1206,
        height: 2622,
      },
    ],
  }),
  defineProject({
    slug: "roborregos",
    category: "robotics",
    featured: true,
    status: "in-progress",
    techStack: [
      "C++",
      "FreeRTOS",
      "ESP32-S3",
      "Python",
      "OpenCV",
      "PlatformIO",
    ],
    image: "pipeline",
    githubUrl: "https://github.com/danieldiazde/RoborregosCandidates",
    title: { en: "RoBorregos Candidates", es: "RoBorregos Candidates" },
    previewDescription: {
      en: "Robot software connecting maze strategy, embedded control, and vision.",
      es: "Software robótico que une estrategia de laberintos, control y visión.",
    },
    shortDescription: {
      en: "I built the current robot software from the ground up: ESP32-S3 control with FreeRTOS, Raspberry Pi vision with OpenCV, and hardware-independent strategy tests. In progress.",
      es: "Desarrollé todo el software actual: control ESP32-S3 con FreeRTOS, visión en Raspberry Pi con OpenCV y pruebas de estrategia independientes del hardware. En progreso.",
    },
    highlights: [
      {
        en: "Layered architecture separates maze exploration and mission state machines from drivetrain, perception, and hardware access.",
        es: "Una arquitectura por capas separa la exploración de laberintos y estados de misión del movimiento, percepción y acceso al hardware.",
      },
      {
        en: "UART connects the vision and control subsystems; heartbeat checks, a safety supervisor, and checkpoint persistence support recovery.",
        es: "UART conecta visión y control; verificaciones de actividad, un supervisor de seguridad y checkpoints persistentes apoyan la recuperación.",
      },
      {
        en: "A robot I/O interface and simulated maze let the strategy run in native tests without the physical robot. Hardware integration is ongoing.",
        es: "Una interfaz de E/S y un laberinto simulado permiten probar la estrategia sin el robot físico. La integración de hardware sigue en desarrollo.",
      },
    ],
    imageLayout: "one",
    images: [
      {
        id: "architecture",
        label: {
          en: "RoBorregos layered software architecture",
          es: "Arquitectura por capas del software de RoBorregos",
        },
        src: "/images/projects/roborregos-architecture.png",
        width: 2400,
        height: 1774,
      },
    ],
  }),
];

const showcaseOrder = [
  "irongrad",
  "teccoach",
  "fledge",
  "archer",
  "roborregos",
  "sap-threat-detector",
  "stelle",
  "pong-rl-agent",
];

export function getShowcaseProjects() {
  return [...projects].sort(
    (a, b) => showcaseOrder.indexOf(a.slug) - showcaseOrder.indexOf(b.slug),
  );
}
