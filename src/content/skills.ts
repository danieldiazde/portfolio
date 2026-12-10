export type SkillGroup = { label: string; items: string[] };

export const skillGroups: SkillGroup[] = [
  { label: "Languages", items: ["Python", "C++", "SQL"] },
  {
    label: "Data & Infrastructure",
    items: ["Snowflake", "dbt", "Airflow", "Kubernetes", "GitHub Actions"],
  },
  {
    label: "Libraries & Testing",
    items: [
      "NumPy",
      "Pandas",
      "XGBoost",
      "scikit-learn",
      "statsmodels",
      "pytest",
      "CMake",
      "ASan/UBSan",
    ],
  },
  {
    label: "Spoken",
    items: [
      "Spanish (native)",
      "English (TOEFL iBT 113/120)",
      "French (DELF B2)",
    ],
  },
];
