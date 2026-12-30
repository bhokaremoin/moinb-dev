import { Box3 } from "three";
import { describe, expect, it } from "vitest";

import { createLaunch } from "./stations/launch";
import { type StationVisit, updateVisit } from "./station-visit";

const FRAME_SECONDS = 0.1;
const SECONDS_UNTIL_CLIMBING = 6;
const SECONDS_FOR_A_WHOLE_LAUNCH = 13;

function watch(visit: StationVisit, isInView: boolean, seconds: number) {
  for (let frame = 0; frame < seconds / FRAME_SECONDS; frame++) {
    updateVisit(visit, {
      isInView,
      frameSeconds: FRAME_SECONDS,
      secondsElapsed: 0,
    });
  }
}

function highestPoint({ station }: StationVisit) {
  return new Box3().setFromObject(station.group).max.y;
}

function visitUntilTheRocketClimbs() {
  const visit = { station: createLaunch(), secondsInView: 0 };
  watch(visit, true, FRAME_SECONDS);
  const waiting = highestPoint(visit);
  watch(visit, true, SECONDS_UNTIL_CLIMBING);
  expect(highestPoint(visit)).toBeGreaterThan(waiting + 1);
  return { visit, waiting };
}

describe("updateVisit", () => {
  it("lets a rocket finish its climb after the visitor scrolls away", () => {
    const { visit } = visitUntilTheRocketClimbs();
    const whenLeaving = highestPoint(visit);

    watch(visit, false, 1);

    expect(highestPoint(visit)).toBeGreaterThan(whenLeaving);
  });

  it("has the next rocket waiting on the pad, not in the air, once the launch is over", () => {
    const { visit, waiting } = visitUntilTheRocketClimbs();

    watch(visit, false, SECONDS_FOR_A_WHOLE_LAUNCH);

    expect(highestPoint(visit)).toBeCloseTo(waiting);
    expect(visit.secondsInView).toBe(0);
  });

  it("starts the wait again when the visitor leaves before the launch", () => {
    const visit = { station: createLaunch(), secondsInView: 0 };
    watch(visit, true, 2);

    watch(visit, false, FRAME_SECONDS);

    expect(visit.secondsInView).toBe(0);
  });
});
