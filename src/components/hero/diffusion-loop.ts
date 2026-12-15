/**
 * The diffusion hero's loop, kept apart from the 3D scene so the page can time its
 * intro against it without loading three.js.
 */

/** Figures the model "generates", one per segment. */
export const N_FIG = 6;
/** Seconds per figure. */
export const SEG = 6;
/** Seconds per loop: every figure once. */
export const DIFFUSION_T = N_FIG * SEG;
/**
 * Seconds per loop when `rest` seconds of pure noise open it, before the first figure.
 * Live, the intro writes the name over that noise every time round.
 */
export const loopT = (rest = 0) => rest + DIFFUSION_T;
