"use client";

import dynamic from "next/dynamic";
import type { SceneId } from "./capture-stage";
import type { ProjectFigure } from "./diffusion-shapes";

const Stage = dynamic(
  () => import("./capture-stage").then((m) => m.CaptureStage),
  {
    ssr: false,
  },
);

export function CaptureEntry(props: {
  scene: SceneId;
  t?: number;
  ss?: number;
  play?: boolean;
  bg?: boolean;
  fig?: ProjectFigure;
}) {
  return <Stage {...props} />;
}
