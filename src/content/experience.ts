import type { CityId } from "./credits";

export type Metric = { value: string; label: string };

export type ExperienceItem = {
  period: string;
  title: string;
  organization: string;
  location?: string;
  upcoming?: boolean;
  /** Company site, linked from the card. */
  url?: string;
  /** One line shown on the site; the bullets stay in the CV. */
  summary?: string;
  /** The city photo on the card. */
  photo?: CityId;
  bullets: string[];
  metrics?: Metric[];
};

export const experienceItems: ExperienceItem[] = [
  {
    period: "Summer 2027",
    title: "Incoming Software Engineering Intern",
    organization: "Duolingo",
    url: "https://www.duolingo.com",
    upcoming: true,
    summary: "Software engineering internship, summer 2027.",
    photo: "pittsburgh",
    bullets: [],
  },
  {
    period: "Jun 2026 – Jan 2027",
    title: "Product Analyst",
    organization: "Banco Plata – Investments",
    url: "https://bancoplata.mx",
    location: "Mexico City",
    summary:
      "Built the investments team's withdrawal-alert pipeline and a churn model over 5.2M weekly user snapshots.",
    photo: "mexico-city",
    bullets: [
      "Shipped a dbt and Airflow pipeline that flags large investment withdrawals daily, traces them to destination banks through SPEI transfer records, and routes severity-tiered alerts to Slack.",
      "Rewrote the models to run incrementally and retuned the thresholds, cutting quarterly alert volume by 80% to 56 cases the team could actually triage.",
      "Deployed a Streamlit dashboard over those models to Kubernetes across dev, stable, and prod, with SSO through oauth2-proxy for two stakeholder teams.",
      "Built a churn feature pipeline in Snowflake, 43 features over 5.2M weekly user snapshots, and trained an XGBoost model reaching 25× lift in the top risk percentile on a three-month out-of-time holdout.",
    ],
    metrics: [
      { value: "80%", label: "alert volume cut" },
      { value: "5.2M", label: "weekly snapshots" },
      { value: "25×", label: "top-percentile lift" },
    ],
  },
];
