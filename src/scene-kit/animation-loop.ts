import { restAfterFrame } from "./frame-pacing";

// Browsers pause animation frames in hidden tabs; without a cap the next frame would jump ahead.
// It is long enough for slow devices, which draw few frames, to keep the right pace.
const MAX_FRAME_SECONDS = 0.5;

export type AnimationLoop = { play: () => void; pause: () => void };

/** Calls `drawFrame` with the seconds since the previous frame, and rests on slow devices. */
export function createAnimationLoop(
  drawFrame: (frameSeconds: number) => void,
  { hasGraphicsCard }: { hasGraphicsCard: boolean },
): AnimationLoop {
  let frameRequest: number | undefined;
  let restTimer: number | undefined;
  let hasRested = false;
  let previousFrameMs: number | undefined;

  function requestFrame() {
    frameRequest = requestAnimationFrame(advanceFrame);
  }

  function advanceFrame(nowMs: number) {
    const msSincePreviousFrame = nowMs - (previousFrameMs ?? nowMs);
    const restMs = restAfterFrame(msSincePreviousFrame, { hasGraphicsCard });
    if (restMs > 0 && !hasRested) {
      hasRested = true;
      restTimer = window.setTimeout(requestFrame, restMs);
      return;
    }
    hasRested = false;
    previousFrameMs = nowMs;
    drawFrame(Math.min(msSincePreviousFrame / 1000, MAX_FRAME_SECONDS));
    requestFrame();
  }

  return {
    play: () => {
      if (frameRequest === undefined) requestFrame();
    },
    pause: () => {
      if (frameRequest !== undefined) cancelAnimationFrame(frameRequest);
      window.clearTimeout(restTimer);
      frameRequest = undefined;
      hasRested = false;
      previousFrameMs = undefined;
    },
  };
}
