import { describe, expect, it } from "vitest";

import { restAfterFrame } from "./frame-pacing";

describe("restAfterFrame", () => {
  it("draws without a break when frames are quick", () => {
    expect(restAfterFrame(16, { hasGraphicsCard: true })).toBe(0);
    expect(restAfterFrame(33, { hasGraphicsCard: true })).toBe(0);
  });

  it("rests as long as a slow frame took", () => {
    expect(restAfterFrame(120, { hasGraphicsCard: true })).toBe(120);
  });

  it("never rests so long that the animation seems stuck", () => {
    expect(restAfterFrame(4000, { hasGraphicsCard: true })).toBe(500);
  });

  it("rests even after a quick frame when the processor does the drawing", () => {
    expect(restAfterFrame(24, { hasGraphicsCard: false })).toBe(24);
  });
});
