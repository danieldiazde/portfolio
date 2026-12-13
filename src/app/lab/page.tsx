import type { Metadata } from "next";
import { CaptureEntry } from "@/components/capture/capture-entry";
import { LabStage, type LoaderId } from "@/components/lab/lab-stage";
import { ScrollbarMetrics } from "@/components/lab/scrollbar-metrics";

export const metadata: Metadata = {
  title: "Lab",
  robots: { index: false, follow: false },
};

const ids = ["sync", "sand-sunrise", "sunrise", "focus", "sand", "none"];

export default async function LabPage({
  searchParams,
}: {
  searchParams: Promise<{
    l?: string;
    p?: string;
    t?: string;
    scene?: string;
    ss?: string;
    h?: string;
  }>;
}) {
  const { l, p, t, scene, ss, h } = await searchParams;
  if (scene === "desert" || scene === "loss" || scene === "sketch") {
    return (
      <CaptureEntry
        scene={scene}
        t={t !== undefined && !Number.isNaN(Number(t)) ? Number(t) : undefined}
        ss={ss ? Number(ss) : undefined}
      />
    );
  }
  const loader = l && ids.includes(l) ? (l as LoaderId) : undefined;
  // `p` freezes a loader's timeline at a fraction (used for stills).
  const frozen =
    p !== undefined && !Number.isNaN(Number(p))
      ? Math.min(1, Math.max(0, Number(p)))
      : undefined;
  return (
    <>
      <ScrollbarMetrics />
      <LabStage
        loader={loader}
        hero={
          h === "desert" || h === "sketch" || h === "loss" || h === "diffusion"
            ? h
            : undefined
        }
        frozen={frozen}
        sceneTime={
          t !== undefined && !Number.isNaN(Number(t)) ? Number(t) : undefined
        }
      />
    </>
  );
}
