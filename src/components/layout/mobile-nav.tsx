"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { primaryNavItems } from "@/config/navigation";
import type { useActiveHomeSection } from "@/hooks/use-active-home-section";
import { createT } from "@/content/copy";
import { cn } from "@/lib/utils";

export function MobileNav({
  navigation,
}: {
  navigation: ReturnType<typeof useActiveHomeSection>;
}) {
  const t = createT("nav");
  const [open, setOpen] = useState(false);
  const { isActiveSection, handleSectionClick } = navigation;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" className="h-10 w-10 lg:hidden">
          <Menu className="h-5 w-5" />
          <span className="sr-only">{t("menu")}</span>
        </Button>
      </SheetTrigger>
      <SheetContent>
        <div className="mt-12 flex flex-col gap-3">
          {primaryNavItems.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              onClick={(event) => {
                setOpen(false);
                handleSectionClick(event, item.key);
              }}
              className={cn(
                "rounded-lg px-3 py-2 text-base text-muted-foreground hover:bg-sand hover:text-foreground",
                isActiveSection(item.key) && "bg-sand text-foreground",
              )}
            >
              {t(item.key)}
            </Link>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
