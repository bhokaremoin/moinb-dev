import { describe, expect, it } from "vitest";

import { restAfterFrame } from "./frame-pacing";

describe("restAfterFrame", () => {
  it("draws without a break when frames are quick", () => {
    expect(restAfterFrame(16)).toBe(0);
    expect(restAfterFrame(33)).toBe(0);
  });

  it("rests as long as a slow frame took", () => {
    expect(restAfterFrame(120)).toBe(120);
  });

  it("never rests so long that the animation seems stuck", () => {
    expect(restAfterFrame(4000)).toBe(500);
  });
});
