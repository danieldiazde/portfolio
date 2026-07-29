import { getLocale, getTranslations } from "next-intl/server";
import { AwardShowcase } from "@/components/awards/award-showcase";
import { awards } from "@/content/awards";
import type { Locale } from "@/i18n/config";
import { pick } from "@/lib/content";
import { Section } from "./section";

export async function AwardsSection() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("awards");

  if (awards.length === 0) {
    return null;
  }

  const items = awards.map((award) => ({
    slug: award.slug,
    image: award.image,
    title: pick(award.title, locale),
    description: pick(award.description, locale),
  }));

  return (
    <Section id="awards" className="site-container scroll-mt-20 pb-20 pt-14">
      <div className="mb-6 max-w-3xl">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {t("title")}
        </h2>
      </div>
      <AwardShowcase items={items} />
    </Section>
  );
}
