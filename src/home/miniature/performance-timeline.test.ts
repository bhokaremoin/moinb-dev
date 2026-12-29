import { describe, expect, it } from "vitest";

import {
  glanceAtVisitor,
  greetingSeconds,
  performanceAt,
  popSize,
  PROJECT_CYCLE_SECONDS,
  PROJECT_PIECE_COUNT,
  projectPieceSize,
  typedShare,
} from "./performance-timeline";

function pieceSizesAt(secondsTyping: number) {
  return Array.from({ length: PROJECT_PIECE_COUNT }, (_, index) =>
    projectPieceSize(index, secondsTyping),
  );
}

describe("the intro", () => {
  it("starts with Jarvis alone, facing the visitor and looking around", () => {
    const start = performanceAt(0.3, "intro");

    expect(start).toMatchObject({
      facingVisitor: 1,
      waving: 0,
      deskArrival: 0,
    });
    expect(Math.abs(start.lookingAround)).toBeGreaterThan(0.5);
  });

  it("waves before the desk arrives", () => {
    expect(performanceAt(2.5, "intro")).toMatchObject({
      facingVisitor: 1,
      waving: 1,
      deskArrival: 0,
    });
  });

  it("ends at the desk, turned away and no longer waving", () => {
    expect(performanceAt(greetingSeconds("intro"), "intro")).toEqual({
      facingVisitor: 0,
      waving: 0,
      lookingAround: 0,
      deskArrival: 1,
    });
  });
});

describe("a later greeting", () => {
  it("keeps the desk while Jarvis turns round, waves and turns back", () => {
    expect(performanceAt(0, "again")).toMatchObject({
      facingVisitor: 0,
      waving: 0,
      deskArrival: 1,
    });
    expect(performanceAt(2, "again")).toMatchObject({
      facingVisitor: 1,
      waving: 1,
      deskArrival: 1,
    });
    expect(performanceAt(greetingSeconds("again"), "again")).toMatchObject({
      facingVisitor: 0,
      waving: 0,
      deskArrival: 1,
    });
  });
});

describe("popSize", () => {
  it("is hidden until its turn and full size once the desk has arrived", () => {
    expect(popSize(0.2, 0.4)).toBeCloseTo(0);
    expect(popSize(1, 0.4)).toBeCloseTo(1);
  });
});

describe("glanceAtVisitor", () => {
  it("looks up for a moment, then goes back to the screens", () => {
    expect(glanceAtVisitor(1)).toBe(0);
    expect(glanceAtVisitor(5.4)).toBe(1);
    expect(glanceAtVisitor(7)).toBe(0);
  });
});

describe("typedShare", () => {
  it("types lines one after another", () => {
    expect(typedShare(0, 6, 0.8)).toBe(1);
    expect(typedShare(1, 6, 0.8)).toBeGreaterThan(0);
    expect(typedShare(1, 6, 0.8)).toBeLessThan(1);
    expect(typedShare(2, 6, 0.8)).toBe(0);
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
