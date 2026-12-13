import type { Metadata } from "next";
import { LabStage } from "@/components/lab/lab-stage";
import { ScrollbarMetrics } from "@/components/lab/scrollbar-metrics";
import { site } from "@/content/site";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  path: "/",
  title: site.title,
  description: site.description,
});

// The site is the lab build: diffusion hero with its intro, then the sections.
// /lab stays as the playground for other loaders and capture scenes.
export default function HomePage() {
  return (
    <>
      <ScrollbarMetrics />
      <LabStage />
    </>
  );
}
