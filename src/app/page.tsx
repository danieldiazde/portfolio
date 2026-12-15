import type { Metadata } from "next";
import { HomeStage } from "@/components/site/home-stage";
import { ScrollbarMetrics } from "@/components/site/scrollbar-metrics";
import { site } from "@/content/site";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  path: "/",
  title: site.title,
  description: site.description,
});

// One page: the diffusion hero, with its controls up from the first frame while the name
// forms and pops into the fog, then the sections.
export default function HomePage() {
  return (
    <>
      <ScrollbarMetrics />
      <HomeStage />
    </>
  );
}
