export const GREETING_SECONDS = 3.4;
const GREETING_EASE_SECONDS = 0.45;

export const PROJECT_PIECE_COUNT = 3;
const SECONDS_PER_PIECE = 2.2;
const FINISHED_PROJECT_SECONDS = 3;
const PIECE_POP_SECONDS = 0.5;
const PROJECT_CLEAR_SECONDS = 0.4;
export const PROJECT_CYCLE_SECONDS =
  SECONDS_PER_PIECE * PROJECT_PIECE_COUNT + FINISHED_PROJECT_SECONDS;

function easeInOut(progress: number): number {
  const clamped = Math.min(Math.max(progress, 0), 1);
  return clamped * clamped * (3 - 2 * clamped);
}

/** How much the character is greeting (1) rather than typing (0). */
export function greetingAmount(secondsSinceGreeting: number): number {
  const rising = easeInOut(secondsSinceGreeting / GREETING_EASE_SECONDS);
  const falling = easeInOut(
    (GREETING_SECONDS - secondsSinceGreeting) / GREETING_EASE_SECONDS,
  );
  return Math.min(rising, falling);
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
