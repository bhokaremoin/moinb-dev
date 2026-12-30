const SLOW_FRAME_MS = 40;
const LONGEST_REST_MS = 500;

/**
 * How long to wait before drawing again. A slow device rests as long as the last frame took,
 * because back-to-back slow frames leave the page no time to react to clicks and scrolling.
 * Without a graphics card that is true of quick frames too: the processor draws all of them.
 */
export function restAfterFrame(
  frameMs: number,
  { hasGraphicsCard }: { hasGraphicsCard: boolean },
): number {
  const isSlowDevice = !hasGraphicsCard || frameMs > SLOW_FRAME_MS;
  return isSlowDevice ? Math.min(frameMs, LONGEST_REST_MS) : 0;
}
