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
  label: string;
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
  title: string;
  previewDescription: string;
  shortDescription: string;
  highlights?: string[];
  metrics?: { value: string; label: string }[];
  imageLayout: ProjectImageLayout;
  images: ProjectImage[];
};

function assertLength(
  project: Project,
  field: "previewDescription" | "shortDescription",
  maxLength: number,
) {
  const value = project[field];

  if (value.length > maxLength) {
    throw new Error(
      `${project.slug}.${field} must be ${maxLength} characters or fewer. Current length: ${value.length}.`,
    );
  }
}

function defineProject(project: Project): Project {
  assertLength(
    project,
    "previewDescription",
    PROJECT_PREVIEW_DESCRIPTION_MAX_LENGTH,
  );
  assertLength(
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
      if (highlight.length > PROJECT_HIGHLIGHT_MAX_LENGTH) {
        throw new Error(
          `${project.slug}.highlights[${index}] must be ${PROJECT_HIGHLIGHT_MAX_LENGTH} characters or fewer. Current length: ${highlight.length}.`,
        );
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
    title: "Irongrad",
    previewDescription:
      "A from-scratch deep learning framework with reverse-mode autograd.",
    shortDescription:
      "A C++20 neural network library built from scratch: tensors, reverse-mode autodiff, composable layers, and Nesterov SGD, verified with numerical gradient checks and sanitizers.",
    metrics: [
      { value: "3.8×", label: "matmul over naive" },
      { value: "17 / 5", label: "tests / gradient checks" },
      { value: "ASan", label: "in CI" },
    ],
    highlights: [
      "Correct gradient accumulation across branching and repeated-use graphs, with Linear, ReLU, and Sequential layers and an end-to-end XOR training example.",
      "17 tests, including five finite-difference gradient checks. CI runs the C++ suite, sanitizers, XOR demo, and benchmarks.",
      "Compared three matmul strategies: row-major loop reordering reached 3.8× over naive at 1024×1024 on the benchmark machine; 32×32 cache blocking did not win.",
    ],
    imageLayout: "one",
    images: [
      {
        id: "cpp-xor-demo",
        label: "C++ XOR model and actual training output",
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
    title: "Archer",
    previewDescription:
      "A reproducible market data and volatility forecasting platform.",
    shortDescription:
      "S&P 500 volatility research with leakage-safe walk-forward evaluation. HAR reduced QLIKE loss by 25.7% relative to the naive baseline across 3,129 out-of-sample forecasts.",
    metrics: [
      { value: "−25.7%", label: "QLIKE loss vs naive" },
      { value: "3,129", label: "out-of-sample forecasts" },
      { value: "103", label: "tests" },
    ],
    highlights: [
      "Immutable Parquet snapshots and SHA-256 manifests tie research inputs and outputs to a Git commit for reproducibility.",
      "Provider fallback and eight data-quality gates flag invalid observations instead of silently discarding them; 103 tests and Ruff run in CI.",
      "Compared HAR, GARCH, VIX-implied, and trailing-month forecasts over 2014–2026 using purged expanding windows. Results measure forecast accuracy, not trading returns.",
    ],
    imageLayout: "two",
    images: [
      {
        id: "forecasts",
        label:
          "Out-of-sample volatility forecasts versus realized volatility, 2014–2026",
        src: "/images/projects/archer-forecasts.png",
        width: 2380,
        height: 1178,
      },
      {
        id: "vix-spread",
        label: "VIX-implied minus realized variance",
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
    title: "SAP Threat Detector",
    previewDescription:
      "A real-time SAP security operations center with anomaly detection.",
    shortDescription:
      "A real-time SOC with a Streamlit dashboard that scores live SAP security logs via Isolation Forest and a Claude-powered triage agent. TEC × SAP Hackathon semifinalist.",
    highlights: [
      "An asynchronous FastAPI pipeline ingests SAP security logs, scores per-IP behavior, and sends HMAC-signed incident webhooks from SAP BTP.",
      "SAP HANA Cloud stores the detection history; the Streamlit dashboard and read-only Claude agent support incident triage.",
    ],
    imageLayout: "two",
    images: [
      {
        id: "architecture",
        label: "Architecture Diagram",
        src: "/images/projects/sap-architecture-diagram.png",
        width: 2558,
        height: 1180,
      },
      {
        id: "dashboard",
        label: "Claude SOC dashboard",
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
    title: "Stelle",
    previewDescription:
      "An AI job application tracker with LLM-powered fit analysis.",
    shortDescription:
      "A full-stack application tracker with AI-powered job fit analysis, job and event discovery, and a hiring pipeline with career tasks. In development.",
    imageLayout: "two",
    images: [
      {
        id: "fit-analyzer",
        label: "Job fit analyzer with demonstration data",
        src: "/images/projects/stelle-fit.png",
        width: 1600,
        height: 1000,
      },
      {
        id: "tracker",
        label: "Application tracker with demonstration data",
        src: "/images/projects/stelle-tracker.png",
        width: 1600,
        height: 1000,
      },
    ],
  }),
  defineProject({
    slug: "teccoach",
    category: "hackathon",
    featured: false,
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
    title: "TecCoach",
    previewDescription:
      "A Gemini-powered academic coach that suggests weekly study priorities.",
    shortDescription:
      "A Gemini-powered academic coach for Tec students that turns course context into weekly priorities and suggested Google Calendar study blocks.",
    highlights: [
      "Combines course context, Canvas deadlines, and Google Calendar events into structured weekly study recommendations.",
      "Students approve suggested study blocks before they are added to Google Calendar. Supabase handles authentication and user-owned data.",
      "A public demo lets visitors explore the product with sample data and no calendar writes.",
    ],
    imageLayout: "two",
    images: [
      {
        id: "study-dashboard",
        label: "Weekly study priorities dashboard",
        src: "/images/projects/teccoach-preview.png",
        width: 1600,
        height: 1000,
      },
      {
        id: "study-calendar",
        label: "Study planning and calendar",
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
    title: "Pong RL Agent",
    previewDescription:
      "A Pong agent trained from scratch with tabular Q-learning.",
    shortDescription:
      "A reinforcement learning Pong agent with a custom Gym-compatible Pygame environment (rigid-body physics) and a tabular Q-learning agent using epsilon-greedy exploration.",
    imageLayout: "one",
    images: [
      {
        id: "agent",
        label: "RL gameplay loop",
        src: "/images/projects/pong-rl-agent.png",
        width: 2560,
        height: 930,
      },
    ],
  }),
  defineProject({
    slug: "fledge",
    category: "software",
    featured: false,
    status: "in-progress",
    techStack: ["Swift", "SwiftUI", "SwiftData", "UserDefaults", "Xcode"],
    image: "academic",
    githubUrl: "https://github.com/danieldiazde/fledge",
    title: "Fledge",
    previewDescription:
      "An iOS companion for building a life in a new city, one mission at a time.",
    shortDescription:
      "A SwiftUI app that turns settling into a new city into a four-week journey, with 36 missions, mood-aware guidance, saved progress, and XP rewards. In development.",
    highlights: [
      "Personalized onboarding surfaces missions around city life, everyday independence, and personal growth.",
      "Guidance adapts to how the user feels, while mission steps and prerequisites make progress tangible.",
      "SwiftData models and local persistence support mission progress; XP and a constellation visualize completed milestones. In development.",
    ],
    imageLayout: "three",
    images: [
      {
        id: "dashboard",
        label: "Fledge mission dashboard with demonstration data",
        src: "/images/projects/fledge-dashboard.png",
        width: 1206,
        height: 2622,
      },
      {
        id: "mission",
        label: "Fledge mission guidance",
        src: "/images/projects/fledge-mission.png",
        width: 1206,
        height: 2622,
      },
      {
        id: "progress",
        label: "Fledge progress constellation with demonstration data",
        src: "/images/projects/fledge-progress.png",
        width: 1206,
        height: 2622,
      },
    ],
  }),
  defineProject({
    slug: "roborregos",
    category: "robotics",
    featured: false,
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
    title: "RoBorregos Candidates",
    previewDescription:
      "Robot software connecting maze strategy, embedded control, and vision.",
    shortDescription:
      "I built the current robot software from the ground up: ESP32-S3 control with FreeRTOS, Raspberry Pi vision with OpenCV, and hardware-independent strategy tests. In progress.",
    highlights: [
      "Layered architecture separates maze exploration and mission state machines from drivetrain, perception, and hardware access.",
      "UART connects the vision and control subsystems; heartbeat checks, a safety supervisor, and checkpoint persistence support recovery.",
      "A robot I/O interface and simulated maze let the strategy run in native tests without the physical robot. Hardware integration is ongoing.",
    ],
    imageLayout: "one",
    images: [
      {
        id: "architecture",
        label: "RoBorregos layered software architecture",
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
