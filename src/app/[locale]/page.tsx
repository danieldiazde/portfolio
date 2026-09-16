import { EducationSection } from "@/components/sections/education-section";
import type { Metadata } from "next";
import { ExperienceTimeline } from "@/components/sections/experience-timeline";
import { FeaturedProjects } from "@/components/sections/featured-projects";
import { HeroSection } from "@/components/sections/hero-section";
import { WritingPreview } from "@/components/sections/writing-preview";
import { createMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/config";
import { site } from "@/content/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return createMetadata({
    locale,
    path: `/${locale}`,
    title: site.title[locale],
    description: locale === "es" ? site.descriptionEs : site.description,
  });
}

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <EducationSection />
      <ExperienceTimeline />
      <FeaturedProjects />
      <WritingPreview />
    </>
  );
}
