const SLOW_FRAME_MS = 40;
const LONGEST_REST_MS = 500;

/**
 * How long to wait before drawing again. A slow device rests as long as the last frame took,
 * because back-to-back slow frames leave the page no time to react to clicks and scrolling.
 */
export function restAfterFrame(frameMs: number): number {
  return frameMs > SLOW_FRAME_MS ? Math.min(frameMs, LONGEST_REST_MS) : 0;
}
