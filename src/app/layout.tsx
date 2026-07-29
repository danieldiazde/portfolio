import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { site } from "@/content/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: site.title.en,
    template: "%s | Daniel Diaz de Leon Morales",
  },
  description: site.description,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();

  return (
    <html lang={locale} suppressHydrationWarning>
      {/* Browser extensions (Grammarly, ColorZilla) inject attributes here
          before React hydrates, so mismatches on body are expected. */}
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
