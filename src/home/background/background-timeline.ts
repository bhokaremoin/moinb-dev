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

/** Where a value is between keyframes of `[progress, value]`, easing in and out of each one. */
function valueAt(progress: number, keyframes: [number, number][]): number {
  const next = keyframes.findIndex(([at]) => progress <= at);
  if (next === 0) return keyframes[0][1];
  if (next === -1) return keyframes[keyframes.length - 1][1];
  const [startsAt, from] = keyframes[next - 1];
  const [endsAt, to] = keyframes[next];
  return (
    from + (to - from) * easeInOut((progress - startsAt) / (endsAt - startsAt))
  );
}

export type Planet = {
  /** Height of the planet's edge in the window: 0 is the bottom, 1 the top. */
  horizon: number;
  /** Radius, in window heights. */
  radius: number;
  /** 0 at night, 1 at sunrise. */
  sunrise: number;
};

/**
 * The planet's edge shows below the hero, sinks out of sight while the visitor reads, and rises
 * with the sun behind the contact section. `progress` is how far down the page they are (0 to 1).
 */
export function planetAt(progress: number, isWide: boolean): Planet {
  return {
    horizon: valueAt(progress, [
      [0, isWide ? 0.13 : 0.06],
      [0.22, -0.12],
      [0.72, -0.16],
      [1, isWide ? 0.5 : 0.46],
    ]),
    radius: valueAt(progress, [
      [0.7, 2.1],
      [1, isWide ? 2.6 : 1.7],
    ]),
    sunrise: valueAt(progress, [
      [0.7, 0.1],
      [1, 1],
    ]),
  };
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
