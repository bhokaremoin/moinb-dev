const IDLE_SECONDS = 3;
const CLIMB_SECONDS = 6.5;
const EMPTY_PAD_SECONDS = 1.5;
const NEXT_ROCKET_SECONDS = 1.5;
export const LAUNCH_CYCLE_SECONDS =
  IDLE_SECONDS + CLIMB_SECONDS + EMPTY_PAD_SECONDS + NEXT_ROCKET_SECONDS;
const IGNITION_SECONDS = 1.2;

export type Launch = {
  /** 0 on the pad, 1 out of sight. */
  climbed: number;
  /** Strength of the engines. */
  thrust: number;
  /** Size of the rocket: the next one grows on the pad after a launch. */
  size: number;
};

function clampShare(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

function easeInOut(progress: number): number {
  const clamped = clampShare(progress);
  return clamped * clamped * (3 - 2 * clamped);
}

/**
 * How far (0 to 1) an object has drifted in from the side. It is all the way in while the middle
 * of its section is well inside the window, and gone before the section leaves.
 */
export function sectionPresence(
  sectionMiddle: number,
  windowHeight: number,
): number {
  const share = sectionMiddle / windowHeight;
  return Math.min(
    easeInOut((1 - share) / 0.35),
    easeInOut((share + 0.25) / 0.3),
  );
}

/** How far (0 to 1) a section has travelled up through the window. */
export function scrollProgress(
  sectionMiddle: number,
  windowHeight: number,
): number {
  return clampShare(1 - sectionMiddle / windowHeight);
}

/** A rocket waits, climbs out of sight, and is replaced by the next one. */
export function launchAt(secondsInView: number): Launch {
  const seconds = secondsInView % LAUNCH_CYCLE_SECONDS;
  const climbing = clampShare((seconds - IDLE_SECONDS) / CLIMB_SECONDS);
  const nextRocketAt = IDLE_SECONDS + CLIMB_SECONDS + EMPTY_PAD_SECONDS;
  if (seconds >= nextRocketAt) {
    return {
      climbed: 0,
      thrust: 0,
      size: easeInOut((seconds - nextRocketAt) / NEXT_ROCKET_SECONDS),
    };
  }
  return {
    climbed: climbing ** 2,
    thrust:
      climbing === 1
        ? 0
        : easeInOut(
            (seconds - IDLE_SECONDS + IGNITION_SECONDS) / IGNITION_SECONDS,
          ),
    size: climbing === 1 ? 0 : 1,
  };
}
