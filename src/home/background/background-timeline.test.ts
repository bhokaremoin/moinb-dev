import { describe, expect, it } from "vitest";

import {
  LAUNCH_CYCLE_SECONDS,
  launchAt,
  scrollProgress,
  sectionPresence,
} from "./background-timeline";

const WINDOW_HEIGHT = 800;

describe("sectionPresence", () => {
  it("keeps an object away until its section comes into the window", () => {
    expect(sectionPresence(900, WINDOW_HEIGHT)).toBe(0);
  });

  it("shows it fully while the section is in the middle of the window", () => {
    expect(sectionPresence(400, WINDOW_HEIGHT)).toBe(1);
  });

  it("takes it away again when the section has scrolled past", () => {
    expect(sectionPresence(-250, WINDOW_HEIGHT)).toBe(0);
  });
});

describe("scrollProgress", () => {
  it("goes from 0 to 1 as the section moves up through the window", () => {
    expect(scrollProgress(1000, WINDOW_HEIGHT)).toBe(0);
    expect(scrollProgress(400, WINDOW_HEIGHT)).toBe(0.5);
    expect(scrollProgress(-100, WINDOW_HEIGHT)).toBe(1);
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
