import type { MutableRefObject, RefObject } from "react";
import type { DesertControls } from "@/components/desert/desert-scene";

export type LoaderProps = {
  controls: MutableRefObject<DesertControls>;
  /** Wrapper around the canvas, for filter/transform effects. */
  stageRef: RefObject<HTMLDivElement | null>;
  /** Opacity layer that fades the hero into the page tone. */
  fadeRef: RefObject<HTMLDivElement | null>;
  /** The real hero headline / one-liner (laid out but hidden until the loader reveals them). */
  headRef: RefObject<HTMLHeadingElement | null>;
  subRef: RefObject<HTMLParagraphElement | null>;
  /** Dawn layout only: the "Hi, I'm " and "." spans, the "Daniel" span, a central scrim. */
  hiRef: RefObject<HTMLSpanElement | null>;
  dotRef: RefObject<HTMLSpanElement | null>;
  wordRef: RefObject<HTMLSpanElement | null>;
  scrimRef: RefObject<HTMLDivElement | null>;
  /** The navbar wordmark the hero "Daniel" lands on. */
  navWordRef: RefObject<HTMLSpanElement | null>;
  setNav: (on: boolean) => void;
  /** Desert has rendered its first frame. */
  ready: boolean;
  /** Debug: freeze the timeline at this progress (0..1). */
  frozen?: number;
  onDone: () => void;
};
