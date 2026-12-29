import { describe, expect, it } from "vitest";

import {
  GREETING_SECONDS,
  greetingAmount,
  PROJECT_CYCLE_SECONDS,
  PROJECT_PIECE_COUNT,
  projectPieceSize,
} from "./performance-timeline";

function pieceSizesAt(secondsTyping: number) {
  return Array.from({ length: PROJECT_PIECE_COUNT }, (_, index) =>
    projectPieceSize(index, secondsTyping),
  );
}

describe("greetingAmount", () => {
  it("greets fully in the middle of the greeting", () => {
    expect(greetingAmount(GREETING_SECONDS / 2)).toBe(1);
  });

  it("starts from typing and goes back to typing", () => {
    expect(greetingAmount(0)).toBe(0);
    expect(greetingAmount(GREETING_SECONDS)).toBe(0);
    expect(greetingAmount(GREETING_SECONDS + 60)).toBe(0);
  });
});

describe("projectPieceSize", () => {
  it("starts with an empty desk", () => {
    expect(pieceSizesAt(0)).toEqual([0, 0, 0]);
  });

  it("adds the pieces one at a time", () => {
    expect(pieceSizesAt(3)).toEqual([1, 0, 0]);
    expect(pieceSizesAt(5)).toEqual([1, 1, 0]);
    expect(pieceSizesAt(7)).toEqual([1, 1, 1]);
  });

  it("clears the desk and starts the next project", () => {
    expect(pieceSizesAt(PROJECT_CYCLE_SECONDS)).toEqual([0, 0, 0]);
    expect(pieceSizesAt(PROJECT_CYCLE_SECONDS + 3)).toEqual([1, 0, 0]);
  });
});
