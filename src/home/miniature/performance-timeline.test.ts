import { describe, expect, it } from "vitest";

import {
  greetingSeconds,
  performanceAt,
  popSize,
  ROUTINE_SECONDS,
  typedShare,
  workRoutineAt,
} from "./performance-timeline";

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

describe("typedShare", () => {
  it("types lines one after another", () => {
    expect(typedShare(0, 6, 0.8)).toBe(1);
    expect(typedShare(1, 6, 0.8)).toBeGreaterThan(0);
    expect(typedShare(1, 6, 0.8)).toBeLessThan(1);
    expect(typedShare(2, 6, 0.8)).toBe(0);
  });
});

describe("workRoutineAt", () => {
  it("starts by typing, with no windows and the hologram left alone", () => {
    expect(workRoutineAt(1)).toMatchObject({
      reaching: 0,
      shaping: 0,
      stretch: 0,
      windows: [{ size: 0 }, { size: 0 }],
    });
  });

  it("flicks the windows off the screens one after the other", () => {
    const afterFirstFlick = workRoutineAt(4.5);

    expect(afterFirstFlick.reaching).toBe(1);
    expect(afterFirstFlick.windows).toEqual([
      { travelled: 1, size: 1 },
      { travelled: 0, size: 0 },
    ]);
    expect(workRoutineAt(6).windows).toEqual([
      { travelled: 1, size: 1 },
      { travelled: 1, size: 1 },
    ]);
  });

  it("then stretches the hologram with both hands", () => {
    const shaping = workRoutineAt(7.3);

    expect(shaping).toMatchObject({ reaching: 0, shaping: 1 });
    expect(shaping.stretch).toBeCloseTo(1);
  });

  it("clears everything and starts again", () => {
    expect(workRoutineAt(ROUTINE_SECONDS)).toEqual(workRoutineAt(0));
    const lastMoment = workRoutineAt(ROUTINE_SECONDS - 0.001);
    expect(lastMoment.shaping).toBeCloseTo(0);
    expect(lastMoment.windows[0].size).toBeCloseTo(0);
  });
});
