import type { Metadata } from "next";
import { site } from "@/content/site";

const siteUrl = site.url;

export function absoluteUrl(path = "") {
  return `${siteUrl}${path}`;
}

type SeoInput = {
  title: string;
  description: string;
  path: string;
};

export function createMetadata({
  title,
  description,
  path,
}: SeoInput): Metadata {
  const url = absoluteUrl(path);

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: "website",
      locale: "en_US",
      url,
      title,
      description,
      siteName: site.name,
      images: [
        {
          url: absoluteUrl("/images/og/default-og.png"),
          width: 1200,
          height: 630,
          alt: `${site.name} portfolio`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [absoluteUrl("/images/og/default-og.png")],
    },
  };
}
