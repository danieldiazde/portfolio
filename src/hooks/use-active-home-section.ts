"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { HomeSection } from "@/config/navigation";
import { homeSections } from "@/config/navigation";
import { usePathname } from "@/i18n/navigation";

export function useActiveHomeSection() {
  const pathname = usePathname();
  const [activeHash, setActiveHash] = useState("");
  const pendingTarget = useRef<string | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => {
    let frame = 0;
    const sections = homeSections.map((id) => ({
      id,
      element: document.getElementById(id),
    }));
    pendingTarget.current = null;

    function updateActiveHash() {
      frame = 0;
      if (pendingTarget.current !== null) return;
      if (window.scrollY < 80) {
        setActiveHash("");
        return;
      }

      const activationLine = Math.min(window.innerHeight * 0.4, 160);
      const activeSection = [...sections]
        .reverse()
        .find(
          ({ element }) =>
            element && element.getBoundingClientRect().top <= activationLine,
        )?.id;

      const isAtBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;

      setActiveHash(
        activeSection ? `#${activeSection}` : isAtBottom ? "#writing" : "",
      );
    }

    function scheduleUpdate() {
      if (!frame) frame = window.requestAnimationFrame(updateActiveHash);
    }

    function finishScroll() {
      clearTimeout(settleTimer.current);
      pendingTarget.current = null;
      scheduleUpdate();
    }

    function onScroll() {
      scheduleUpdate();
      if (pendingTarget.current !== null) {
        clearTimeout(settleTimer.current);
        settleTimer.current = setTimeout(finishScroll, 160);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (
        [
          "ArrowUp",
          "ArrowDown",
          "PageUp",
          "PageDown",
          "Home",
          "End",
          " ",
        ].includes(event.key)
      )
        finishScroll();
    }

    updateActiveHash();
    window.addEventListener("hashchange", scheduleUpdate);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", finishScroll);
    window.addEventListener("wheel", finishScroll, { passive: true });
    window.addEventListener("touchstart", finishScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", scheduleUpdate);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", finishScroll);
      window.removeEventListener("wheel", finishScroll);
      window.removeEventListener("touchstart", finishScroll);
      window.removeEventListener("keydown", onKeyDown);
      clearTimeout(settleTimer.current);
    };
  }, [pathname]);

  function isActiveSection(section: HomeSection) {
    if (section === "writing") {
      return (
        (pathname === "/" && activeHash === "#writing") ||
        pathname === "/writing" ||
        pathname.startsWith("/writing/")
      );
    }

    return pathname === "/" && activeHash === `#${section}`;
  }

  function selectTarget(hash: string) {
    pendingTarget.current = hash;
    setActiveHash(hash);
    clearTimeout(settleTimer.current);
    // Also clear when clicking an anchor that is already at its destination.
    settleTimer.current = setTimeout(() => {
      pendingTarget.current = null;
    }, 200);
  }

  function handleHomeClick(event: MouseEvent<HTMLAnchorElement>) {
    if (
      pathname !== "/" ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    event.preventDefault();
    selectTarget("");
    window.history.pushState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  function handleSectionClick(
    event: MouseEvent<HTMLAnchorElement>,
    section: HomeSection,
  ) {
    if (
      pathname !== "/" ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    const element = document.getElementById(section);
    if (!element) return;
    event.preventDefault();
    window.history.pushState(
      null,
      "",
      `${window.location.pathname}${window.location.search}#${section}`,
    );
    selectTarget(`#${section}`);
    element.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  return {
    handleSectionClick,
    handleHomeClick,
    activeHash,
    isActiveSection,
    pathname,
  };
}
