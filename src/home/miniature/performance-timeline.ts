const LOOK_AROUND_SECONDS = 1.4;
const TURN_SECONDS = 0.8;
const WAVE_SECONDS = 2.6;
const ARM_RAISE_SECONDS = 0.4;
const DESK_ARRIVAL_SECONDS = 2.2;
// Jarvis turns once the desk is close enough to turn to.
const TURN_AFTER_DESK_STARTS_SECONDS = 1.4;

const SECONDS_PER_CODE_LINE = 0.55;
const FULL_SCREEN_SECONDS = 2.5;

const TYPING_SECONDS = 3;
const FLICK_SECONDS = 1.5;
const HAND_TO_SCREEN_SECONDS = 0.4;
const SHAPING_STARTS_AT = TYPING_SECONDS + FLICK_SECONDS * 2;
const STRETCH_SECONDS = 2.6;
export const ROUTINE_SECONDS = SHAPING_STARTS_AT + STRETCH_SECONDS * 3;

/** How far each part of the performance has got, from 0 to 1. */
export type Performance = {
  facingVisitor: number;
  waving: number;
  /** Where the head is turned while looking around, from -1 to 1. */
  lookingAround: number;
  deskArrival: number;
};

/** The intro starts with Jarvis alone; a later greeting starts from the desk. */
export type GreetingKind = "intro" | "again";

function easeInOut(progress: number): number {
  const clamped = Math.min(Math.max(progress, 0), 1);
  return clamped * clamped * (3 - 2 * clamped);
}

function waveStart(kind: GreetingKind): number {
  return kind === "intro" ? LOOK_AROUND_SECONDS : TURN_SECONDS;
}

function turnToDeskStart(kind: GreetingKind): number {
  const waveEnd = waveStart(kind) + WAVE_SECONDS;
  return kind === "intro" ? waveEnd + TURN_AFTER_DESK_STARTS_SECONDS : waveEnd;
}

export function greetingSeconds(kind: GreetingKind): number {
  return turnToDeskStart(kind) + TURN_SECONDS;
}

export function performanceAt(
  secondsSinceGreeting: number,
  kind: GreetingKind,
): Performance {
  const seconds = secondsSinceGreeting;
  const waveStartsAt = waveStart(kind);
  const waveEndsAt = waveStartsAt + WAVE_SECONDS;
  const isIntro = kind === "intro";

  const turnedToVisitor = isIntro ? 1 : easeInOut(seconds / TURN_SECONDS);
  const turnedToDesk = easeInOut(
    (seconds - turnToDeskStart(kind)) / TURN_SECONDS,
  );
  const isLookingAround = isIntro && seconds < LOOK_AROUND_SECONDS;

  return {
    facingVisitor: Math.min(turnedToVisitor, 1 - turnedToDesk),
    waving: Math.min(
      easeInOut((seconds - waveStartsAt) / ARM_RAISE_SECONDS),
      easeInOut((waveEndsAt - seconds) / ARM_RAISE_SECONDS),
    ),
    lookingAround: isLookingAround
      ? Math.sin((seconds / LOOK_AROUND_SECONDS) * Math.PI * 2)
      : 0,
    deskArrival: isIntro
      ? Math.min(Math.max((seconds - waveEndsAt) / DESK_ARRIVAL_SECONDS, 0), 1)
      : 1,
  };
}

/** Size of something that pops up part-way through the desk's arrival, a little too big at first. */
export function popSize(deskArrival: number, startsAt: number): number {
  const progress = Math.min(Math.max((deskArrival - startsAt) / 0.45, 0), 1);
  const overshoot = 1.4;
  const remaining = progress - 1;
  return 1 + (overshoot + 1) * remaining ** 3 + overshoot * remaining ** 2;
}

/** How much (0 to 1) of a line of code is typed. A full screen stays a moment, then restarts. */
export function typedShare(
  lineIndex: number,
  lineCount: number,
  secondsTyping: number,
): number {
  const cycleSeconds =
    secondsTyping % (lineCount * SECONDS_PER_CODE_LINE + FULL_SCREEN_SECONDS);
  const share = cycleSeconds / SECONDS_PER_CODE_LINE - lineIndex;
  return Math.min(Math.max(share, 0), 1);
}

/** Where each part of the work is, from 0 to 1. */
export type WorkRoutine = {
  /** How far the right hand is raised to the screens. */
  reaching: number;
  /** How far the raised hand has swept from the screens to the side. */
  sweep: number;
  /** The windows flicked off the screens: how far along their way, and their size. */
  windows: { travelled: number; size: number }[];
  /** 1 while turned to the big hologram with it between the hands. */
  shaping: number;
  stretch: number;
};

/** Jarvis types, flicks windows off the screens, then shapes a hologram by hand, and repeats. */
export function workRoutineAt(secondsTyping: number): WorkRoutine {
  const seconds = secondsTyping % ROUTINE_SECONDS;
  const secondFlickAt = TYPING_SECONDS + FLICK_SECONDS;
  const secondsShaping = seconds - SHAPING_STARTS_AT;

  const travelled = [TYPING_SECONDS, secondFlickAt].map((flickAt) =>
    easeInOut(
      (seconds - flickAt - HAND_TO_SCREEN_SECONDS) /
        (FLICK_SECONDS - HAND_TO_SCREEN_SECONDS),
    ),
  );
  const backToScreens = easeInOut(
    (seconds - secondFlickAt) / HAND_TO_SCREEN_SECONDS,
  );
  const clearing = easeInOut((ROUTINE_SECONDS - seconds) / TURN_SECONDS);
  const shaping = Math.min(easeInOut(secondsShaping / TURN_SECONDS), clearing);

  return {
    reaching: Math.min(
      easeInOut((seconds - TYPING_SECONDS) / HAND_TO_SCREEN_SECONDS),
      1 - easeInOut(secondsShaping / TURN_SECONDS),
    ),
    sweep: travelled[0] * (1 - backToScreens) + travelled[1],
    windows: travelled.map((share) => ({
      travelled: share,
      size: Math.min(share * 3, 1, clearing),
    })),
    shaping,
    stretch:
      shaping *
      (0.5 - 0.5 * Math.cos((secondsShaping / STRETCH_SECONDS) * Math.PI * 2)),
  };
}
