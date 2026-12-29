const LOOK_AROUND_SECONDS = 1.4;
const TURN_SECONDS = 0.8;
const WAVE_SECONDS = 2.6;
const ARM_RAISE_SECONDS = 0.4;
const DESK_ARRIVAL_SECONDS = 1.5;
// Jarvis turns once the desk is close enough to turn to.
const TURN_AFTER_DESK_STARTS_SECONDS = 0.7;

export const PROJECT_PIECE_COUNT = 3;
const SECONDS_PER_PIECE = 2.2;
const FINISHED_PROJECT_SECONDS = 3;
const PIECE_POP_SECONDS = 0.5;
const PROJECT_CLEAR_SECONDS = 0.4;
export const PROJECT_CYCLE_SECONDS =
  SECONDS_PER_PIECE * PROJECT_PIECE_COUNT + FINISHED_PROJECT_SECONDS;

const SECONDS_PER_CODE_LINE = 0.55;
const FULL_SCREEN_SECONDS = 1.5;
const GLANCE_EVERY_SECONDS = 9;
const GLANCE_STARTS_AT = 4.5;
const GLANCE_SECONDS = 1.8;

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

/** Now and then Jarvis looks up from work (0) over the shoulder at the visitor (1). */
export function glanceAtVisitor(secondsTyping: number): number {
  const sinceGlance = (secondsTyping % GLANCE_EVERY_SECONDS) - GLANCE_STARTS_AT;
  return Math.min(
    easeInOut(sinceGlance / 0.45),
    easeInOut((GLANCE_SECONDS - sinceGlance) / 0.45),
  );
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

/**
 * Size (0 to 1) of one piece of the project on the desk. Pieces appear one by one while the
 * character types, stay together for a moment, then clear so the next project can start.
 */
export function projectPieceSize(
  pieceIndex: number,
  secondsTyping: number,
): number {
  const cycleSeconds = secondsTyping % PROJECT_CYCLE_SECONDS;
  const appearsAt = SECONDS_PER_PIECE * (pieceIndex + 1) - PIECE_POP_SECONDS;
  const appearing = easeInOut((cycleSeconds - appearsAt) / PIECE_POP_SECONDS);
  const clearing = easeInOut(
    (PROJECT_CYCLE_SECONDS - cycleSeconds) / PROJECT_CLEAR_SECONDS,
  );
  return Math.min(appearing, clearing);
}
