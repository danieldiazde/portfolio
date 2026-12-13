/** Hand-off between the 2D intro and the 3D diffusion scene: the scene publishes where its particles sit on screen. */
export const bridge = {
  /** Current screen position (CSS px) of 3D particle `j`; false if it is off screen. */
  project: null as null | ((j: number, out: [number, number]) => boolean),
  /** Number of 3D particles. */
  count: 0,
};
