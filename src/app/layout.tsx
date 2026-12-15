import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Inter_Tight } from "next/font/google";
import { site } from "@/content/site";
import "./globals.css";

// the site's one typeface; the hero's canvas draws its name in it too
const sans = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: site.title,
    template: `%s | ${site.name}`,
  },
  description: site.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={sans.variable} suppressHydrationWarning>
      <body className="min-h-svh bg-background font-sans antialiased">
        {/* every page draws its own full-screen chrome (nav, footer) */}
        <main>{children}</main>
        <Analytics />
      </body>
    </html>
  );
}
