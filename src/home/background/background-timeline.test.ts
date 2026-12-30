import { describe, expect, it } from "vitest";

import {
  LAUNCH_CYCLE_SECONDS,
  launchAt,
  planetAt,
} from "./background-timeline";

describe("planetAt", () => {
  it("shows the planet's edge at the foot of the first screen", () => {
    const { horizon, sunrise } = planetAt(0, true);

    expect(horizon).toBeGreaterThan(0);
    expect(horizon).toBeLessThan(0.2);
    expect(sunrise).toBeLessThan(0.2);
  });

  it("keeps the planet out of sight behind the long text in the middle", () => {
    for (const progress of [0.25, 0.5, 0.7]) {
      expect(planetAt(progress, true).horizon).toBeLessThan(0);
      expect(planetAt(progress, false).horizon).toBeLessThan(0);
    }
  });

  it("rises with the sun at the end of the page", () => {
    expect(planetAt(1, true)).toEqual({
      horizon: 0.5,
      radius: 2.6,
      sunrise: 1,
    });
  });
});

describe("launchAt", () => {
  it("starts with a rocket waiting on the pad", () => {
    expect(launchAt(0)).toEqual({ climbed: 0, thrust: 0, size: 1 });
  });

  it("lights the engines before leaving the ground", () => {
    const ignition = launchAt(2.9);

    expect(ignition.climbed).toBe(0);
    expect(ignition.thrust).toBeGreaterThan(0.5);
  });

  it("climbs faster and faster", () => {
    const firstPart = launchAt(5).climbed;
    const secondPart = launchAt(7).climbed - firstPart;

    expect(firstPart).toBeGreaterThan(0);
    expect(secondPart).toBeGreaterThan(firstPart);
  });

  it("leaves the pad empty, then brings the next rocket", () => {
    expect(launchAt(10).size).toBe(0);
    expect(launchAt(LAUNCH_CYCLE_SECONDS)).toEqual(launchAt(0));
  });
});
