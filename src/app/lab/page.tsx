import type { Metadata } from "next";
import { LabStage, type LoaderId } from "@/components/lab/lab-stage";

export const metadata: Metadata = {
  title: "Lab",
  robots: { index: false, follow: false },
};

const ids = ["sand-sunrise", "sunrise", "focus", "sand", "none"];

export default async function LabPage({
  searchParams,
}: {
  searchParams: Promise<{ l?: string; p?: string; t?: string }>;
}) {
  const { l, p, t } = await searchParams;
  const loader = l && ids.includes(l) ? (l as LoaderId) : undefined;
  // `p` freezes a loader's timeline at a fraction (used for stills).
  const frozen =
    p !== undefined && !Number.isNaN(Number(p))
      ? Math.min(1, Math.max(0, Number(p)))
      : undefined;
  return (
    <LabStage
      loader={loader}
      frozen={frozen}
      sceneTime={
        t !== undefined && !Number.isNaN(Number(t)) ? Number(t) : undefined
      }
    />
  );
}
