import type { Station } from "./stations/station";

export type StationVisit = {
  station: Station;
  secondsInView: number;
};

/**
 * Moves a station while its spot is in the window. One that has sent something out of its spot,
 * such as a rocket, carries on until that is gone, or it would hang over the rest of the page.
 */
export function updateVisit(
  visit: StationVisit,
  {
    isInView,
    frameSeconds,
    secondsElapsed,
  }: { isInView: boolean; frameSeconds: number; secondsElapsed: number },
) {
  const { station, secondsInView } = visit;
  const isResting = !isInView && secondsInView === 0;
  if (isResting) return;

  const goesOn = isInView || station.reachesOutside?.(secondsInView);
  visit.secondsInView = goesOn ? secondsInView + frameSeconds : 0;
  station.update(secondsElapsed, visit.secondsInView);
}
