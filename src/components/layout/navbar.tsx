"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { primaryNavItems } from "@/config/navigation";
import { useActiveHomeSection } from "@/hooks/use-active-home-section";
import { createT } from "@/content/copy";
import { cn } from "@/lib/utils";
import { MobileNav } from "./mobile-nav";

// /lab and /capture draw their own full-screen UI over the site chrome; rendering
// the chrome there would leave hidden links in the tab order.
export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/lab") || pathname?.startsWith("/capture")) {
    return null;
  }
  return <>{children}</>;
}

export function Navbar() {
  const t = createT("nav");
  const navigation = useActiveHomeSection();
  const { isActiveSection, handleHomeClick, handleSectionClick } = navigation;

  return (
    <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-md">
      <div className="site-container flex h-16 items-center justify-between gap-4">
        <Link
          href="/"
          onClick={handleHomeClick}
          className="font-serif text-xl tracking-tight text-foreground"
        >
          Daniel Díaz de León
        </Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {primaryNavItems.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              onClick={(event) => handleSectionClick(event, item.key)}
              className={cn(
                "rounded-lg border border-line px-4 py-1.5 text-sm text-muted-foreground transition-colors duration-150 hover:bg-sand hover:text-foreground",
                isActiveSection(item.key) && "bg-sand text-foreground",
              )}
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>
        <MobileNav navigation={navigation} />
      </div>
    </header>
  );
}
