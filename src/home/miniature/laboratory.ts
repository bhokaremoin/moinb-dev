import { Group, Vector3 } from "three";

import { createAiCore } from "./ai-core";
import { createDataDrone } from "./data-drone";
import { createLabFloor } from "./lab-floor";
import { showAtSize } from "../scene-kit/mesh-builders";
import { popSize } from "./performance-timeline";
import { createRobotArm } from "./robot-arm";
import { createServerRack } from "./server-racks";

const RACK_PLACES: { x: number; z: number; turn: number }[] = [
  { x: 0.1, z: -1.62, turn: 0 },
  { x: 0.62, z: -1.62, turn: 0 },
  { x: 1.12, z: -1.36, turn: -Math.PI / 4 },
  { x: 1.49, z: -0.99, turn: -Math.PI / 4 },
];
const CORE_PLACE = new Vector3(-1.32, 0, -0.85);
const ROBOT_ARM_PLACE = new Vector3(-1.5, 0, 0.3);

export type Laboratory = {
  group: Group;
  /** `assembled` goes from 0, only the floor, to 1, the whole lab. */
  update: (seconds: number, assembled: number) => void;
};

/** Everything around the desk that shows how much is going on. */
export function createLaboratory(): Laboratory {
  const group = new Group();
  const floor = createLabFloor();
  const racks = RACK_PLACES.map(({ x, z, turn }, index) => {
    const rack = createServerRack(index);
    rack.group.position.set(x, 0, z);
    rack.group.rotation.y = turn;
    return rack;
  });
  const core = createAiCore();
  core.group.position.copy(CORE_PLACE);
  const robotArm = createRobotArm();
  robotArm.group.position.copy(ROBOT_ARM_PLACE);
  const drones = [
    createDataDrone(
      new Vector3(-1.2, 2.45, -0.8),
      new Vector3(0.2, 2.6, -1.3),
      0,
    ),
    createDataDrone(
      new Vector3(1.5, 2.3, -0.6),
      new Vector3(1.35, 1.5, 0.7),
      4,
    ),
  ];

  // Built up one after the other.
  const equipment = [...racks, core, robotArm, ...drones];
  group.add(floor.group, ...equipment.map((item) => item.group));

  return {
    group,
    update: (seconds, assembled) => {
      floor.update(seconds, assembled);
      equipment.forEach((item, index) => {
        const startsAt = (index / (equipment.length - 1)) * 0.55;
        showAtSize(item.group, popSize(assembled, startsAt));
        if (item.group.visible) item.update(seconds);
      });
    },
  };
}
