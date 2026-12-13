import type { Metadata } from "next";
import { CaptureEntry } from "@/components/capture/capture-entry";

export const metadata: Metadata = {
  title: "Capture",
  robots: { index: false, follow: false },
};

/** Deterministic render target for the baked hero videos: /capture?scene=desert|loss|sketch|diffusion&t=<s>&play=1 (diffusion: &fig=archer|irongrad|works for a project figure) */
export default async function CapturePage({
  searchParams,
}: {
  searchParams: Promise<{
    scene?: string;
    t?: string;
    ss?: string;
    play?: string;
    bg?: string;
    fig?: string;
  }>;
}) {
  const { scene, t, ss, play, bg, fig } = await searchParams;
  if (
    scene !== "desert" &&
    scene !== "loss" &&
    scene !== "sketch" &&
    scene !== "diffusion" &&
    scene !== "intro"
  )
    return null;
  return (
    <CaptureEntry
      scene={scene}
      t={t !== undefined && !Number.isNaN(Number(t)) ? Number(t) : undefined}
      ss={ss ? Number(ss) : undefined}
      play={play === "1"}
      bg={bg !== "0"}
      fig={fig === "archer" || fig === "irongrad" || fig === "works" ? fig : undefined}
    />
  );
}
