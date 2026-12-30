import { describe, expect, it } from "vitest";

import { routeCable, type StopBox } from "./cable-route";

const PAGE_WIDTH = 1280;
const PHONE_WIDTH = 390;
const START = { x: 1000, y: 500 };

function stop(overrides: Partial<StopBox>): StopBox {
  return {
    x: 1100,
    top: 800,
    ground: 900,
    bottom: 940,
    floorReach: 80,
    ...overrides,
  };
}

describe("routeCable", () => {
  it("starts at the lab and ends at the near side of the last stop's floor", () => {
    const route = routeCable(START, [stop({})], PAGE_WIDTH);

    expect(route[0]).toMatchObject(START);
    expect(route.at(-1)).toMatchObject({ x: 1020, y: 900 });
  });

  it("is off a phone's screen before the text under a station starts", () => {
    const first = stop({ x: 195 });
    const second = stop({ x: 195, top: 1500, ground: 1600, bottom: 1640 });
    const route = routeCable({ x: 195, y: 500 }, [first, second], 390);

    const leavesAt = route.findIndex(({ y }) => y === first.bottom);
    const outside = route[leavesAt + 1];
    expect(outside.x).toBeGreaterThan(390);
    expect(outside.y - first.bottom).toBeLessThanOrEqual(20);
  });

  it("docks beside a floor instead of crossing what stands on it", () => {
    const left = stop({ x: 300, top: 1100, ground: 1200, bottom: 1240 });
    const route = routeCable(START, [stop({}), left], PAGE_WIDTH);

    const overLeftFloor = route.filter(
      ({ x, y }) => Math.abs(x - 300) < 80 && y > 1100 && y <= 1200,
    );
    expect(overLeftFloor).toEqual([]);
    expect(route.at(-1)).toMatchObject({ x: 380, y: 1200 });
  });

  it("never runs back up the page, so it can light up as the visitor scrolls", () => {
    const route = routeCable(
      START,
      [
        stop({}),
        stop({ x: 1100, top: 1000, ground: 1100, bottom: 1140 }),
        stop({ x: 300, top: 1300, ground: 1400, bottom: 1440 }),
      ],
      PAGE_WIDTH,
    );

    const heights = route.map((point) => point.y);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
  });

  it("changes sides in the gap between two stops, clear of the text beside them", () => {
    const left = stop({ x: 300, top: 1100, ground: 1200, bottom: 1240 });
    const route = routeCable(START, [stop({}), left], PAGE_WIDTH);

    const betweenSides = route.filter(({ x }) => x > 381 && x < 1099);
    const inGap = betweenSides.filter(({ y }) => y > 940 && y < 1100);
    expect(inGap.length).toBeGreaterThanOrEqual(2);
  });

  it("goes round the text on a phone by leaving the side of the screen", () => {
    const next = stop({ x: 195, top: 1500, ground: 1600, bottom: 1640 });
    const route = routeCable(
      { x: 195, y: 500 },
      [stop({ x: 330 }), next],
      PHONE_WIDTH,
    );

    const besideText = route.filter(({ y }) => y > 950 && y < 1450);
    expect(besideText.length).toBeGreaterThanOrEqual(2);
    for (const { x } of besideText) expect(x).toBeGreaterThan(PHONE_WIDTH);
  });

  it("goes straight to a station it starts beside, without climbing over it", () => {
    const station = {
      x: 900,
      top: 100,
      ground: 300,
      bottom: 320,
      floorReach: 120,
    };

    const route = routeCable({ x: 1300, y: 250 }, [station], 1280);

    expect(route).toEqual([
      { x: 1300, y: 250, depth: 0 },
      { x: 1020, y: 300, depth: 0 },
    ]);
  });
});
