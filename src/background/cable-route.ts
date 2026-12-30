/** Text fills a narrower page, so there is no free space for the cable to run beside it. */
const MIN_WIDTH_WITH_FREE_SPACE = 640;
const OUTSIDE_SCREEN = 28;
const LONG_GAP = 140;
/** On phones the text starts this close under a station, so the cable is off the screen by then. */
const SPACE_UNDER_STATION = 14;
const SAME_SIDE = 40;

export type PagePoint = { x: number; y: number };

/** A point on the page, in pixels. Below 0, `depth` is behind the page. */
export type CablePoint = PagePoint & { depth: number };

/** Where a station stands on the page. `floorReach` is half the width of its floor. */
export type StopBox = {
  x: number;
  top: number;
  ground: number;
  bottom: number;
  floorReach: number;
};

/** Free space between two stations, where the cable can cross the page. */
function pathThroughGap(
  from: PagePoint,
  to: PagePoint,
  pageWidth: number,
): CablePoint[] {
  const gap = to.y - from.y;
  const startsBesideStation = gap <= 0;
  if (startsBesideStation) return [];
  if (pageWidth < MIN_WIDTH_WITH_FREE_SPACE && gap > LONG_GAP) {
    const x = pageWidth + OUTSIDE_SCREEN;
    return [
      { x, y: from.y + SPACE_UNDER_STATION, depth: -60 },
      { x, y: to.y - Math.min(gap * 0.3, 90), depth: -60 },
    ];
  }
  if (Math.abs(to.x - from.x) < SAME_SIDE) return [];
  const across = (share: number) => from.x + (to.x - from.x) * share;
  return [
    { x: across(0.18), y: from.y + gap * 0.42, depth: -80 },
    { x: across(0.82), y: from.y + gap * 0.58, depth: -80 },
  ];
}

/**
 * The points the cable passes. It docks at the near side of each floor, clear of what stands on
 * it, and leaves from underneath.
 */
export function routeCable(
  start: PagePoint,
  stops: StopBox[],
  pageWidth: number,
): CablePoint[] {
  const route: CablePoint[] = [{ ...start, depth: 0 }];
  let from = start;
  stops.forEach(({ x, top, ground, bottom, floorReach }, index) => {
    const isLast = index === stops.length - 1;
    const throughGap = pathThroughGap(from, { x, y: top }, pageWidth);
    const comesFrom = (throughGap.at(-1) ?? from).x;
    const dockX = comesFrom > x + SAME_SIDE ? x + floorReach : x - floorReach;
    route.push(...throughGap, { x: dockX, y: ground, depth: 0 });
    if (!isLast) route.push({ x, y: bottom, depth: 0 });
    from = { x, y: bottom };
  });
  return route;
}
