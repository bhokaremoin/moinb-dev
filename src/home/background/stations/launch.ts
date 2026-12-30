import { Group } from "three";

import { launchAt } from "../background-timeline";
import { createRocketModel } from "./rocket";
import { createPlatform, type Station } from "./station";

const ROCKET_SIZE = 0.8;
/** Far enough to leave the top of any window. */
const CLIMB_HEIGHT = 24;

/** The end of the cable: a rocket that takes off a moment after the visitor arrives. */
export function createLaunch(): Station {
  const group = new Group();
  const rocket = createRocketModel();
  rocket.group.scale.setScalar(ROCKET_SIZE);
  group.add(createPlatform(), rocket.group);

  return {
    group,
    height: 2,
    update: (seconds, secondsInView) => {
      rocket.update(seconds, launchAt(secondsInView), CLIMB_HEIGHT);
    },
    reachesOutside: (secondsInView) => launchAt(secondsInView).climbed > 0,
  };
}
