import type { Metadata } from "next";
import { EducationSection } from "@/components/sections/education-section";
import { ExperienceTimeline } from "@/components/sections/experience-timeline";
import { FeaturedProjects } from "@/components/sections/featured-projects";
import { HeroSection } from "@/components/sections/hero-section";
import { site } from "@/content/site";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  path: "/",
  title: site.title,
  description: site.description,
});

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <EducationSection />
      <ExperienceTimeline />
      <FeaturedProjects />
    </>
  );
}
