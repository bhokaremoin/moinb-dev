import { Group, Vector3 } from "three";

import { createHologram, createHologramWindow } from "./hologram";
import {
  ball,
  cylinder,
  glowing,
  limb,
  matte,
  metal,
  roundedBox,
  showAtSize,
} from "../scene-kit/mesh-builders";
import { mergeMeshes } from "../scene-kit/merge-meshes";
import { createMonitorWall } from "./monitor-wall";
import { popSize, type WorkRoutine } from "./performance-timeline";

const DESK_TOP = 1.12;
// Slightly to Jarvis's right, so Jarvis doesn't hide the middle screen.
const DESK_CENTRE_X = -0.12;
const ARRIVES_FROM_BEHIND = 2.2;
/** On the ground beside the desk, on the visitor's side. */
export const HOLOGRAM_SPOT = new Vector3(-0.2, 0, 0.93);
const WINDOW_START = new Vector3(-0.15, 1.6, 0.95);
const WINDOW_SPOTS = [
  new Vector3(-0.28, 2.28, 0.95),
  new Vector3(-1.0, 2.2, 0.72),
];

const COLORS = {
  wood: "#d9a877",
  frame: "#39415a",
  keyboard: "#c9cfdd",
  pot: "#f2f3f7",
  leaf: "#2fa86a",
  helmet: "#1b1e26",
  helmetVisor: "#4c5a86",
  helmetStripe: "#a6e22e",
};

export type Workspace = {
  /** What stands on the floor beside the desk. */
  surroundings: Group;
  /** Modelled for someone at its origin looking along +z, so it can be turned with them. */
  workstation: Group;
  update: (work: {
    seconds: number;
    secondsTyping: number;
    deskArrival: number;
    routine: WorkRoutine;
  }) => void;
};

function createStandingDesk(): Group {
  const group = new Group();
  const frame = metal(COLORS.frame);
  group.add(
    roundedBox([2.4, 0.08, 0.76], 0.035, matte(COLORS.wood, 0.6), [
      DESK_CENTRE_X,
      DESK_TOP - 0.04,
      0.88,
    ]),
  );
  for (const side of [-1, 1]) {
    const x = DESK_CENTRE_X + side * 0.95;
    group.add(
      roundedBox([0.13, 0.55, 0.13], 0.02, frame, [x, 0.3, 0.9]),
      roundedBox([0.09, 0.6, 0.09], 0.02, matte("#8d96ab", 0.4), [
        x,
        0.78,
        0.9,
      ]),
      roundedBox([0.14, 0.06, 0.66], 0.025, frame, [x, 0.03, 0.9]),
    );
  }
  return group;
}

function createKeyboard(): Group {
  const group = new Group();
  group.position.set(0, DESK_TOP, 0.66);
  group.add(
    roundedBox(
      [0.56, 0.03, 0.2],
      0.012,
      matte(COLORS.keyboard, 0.5),
      [0, 0.016, 0],
    ),
    roundedBox(
      [0.5, 0.012, 0.15],
      0.005,
      glowing("#4cc4ff", 0.7),
      [0, 0.03, 0],
    ),
  );
  return group;
}

function createPlant(): Group {
  const group = new Group();
  const leaf = matte(COLORS.leaf);
  group.position.set(1.14, 0, 1.0);
  group.scale.setScalar(0.85);
  group.add(cylinder(0.17, 0.28, matte(COLORS.pot), [0, 0.14, 0]));
  for (let index = 0; index < 6; index++) {
    const angle = (index / 6) * Math.PI * 2;
    const blade = limb(0.34, 0.06, leaf);
    blade.position.set(Math.cos(angle) * 0.13, 0.5, Math.sin(angle) * 0.13);
    blade.rotation.set(Math.sin(angle) * 0.5, 0, -Math.cos(angle) * 0.5);
    group.add(blade);
  }
  return group;
}

function createMug(): Group {
  const group = new Group();
  const ceramic = matte("#f7f8fa", 0.4);
  group.position.set(-0.52, DESK_TOP, 0.62);
  group.add(
    cylinder(0.085, 0.17, ceramic, [0, 0.085, 0]),
    cylinder(0.07, 0.01, matte("#4a2c1c", 0.3), [0, 0.168, 0]),
  );
  return group;
}

function createHelmet(): Group {
  const group = new Group();
  const shell = matte(COLORS.helmet, 0.35);
  const visor = matte(COLORS.helmetVisor, 0.15);
  const stripe = matte(COLORS.helmetStripe);
  group.position.set(0.52, 0.19, 1.3);
  group.rotation.y = -0.35;
  group.add(
    ball([0.2, 0.22, 0.24], shell, [0, 0, 0]),
    ball([0.186, 0.125, 0.212], visor, [0, 0.03, 0.04]),
    roundedBox([0.3, 0.12, 0.27], 0.058, shell, [0, -0.14, 0.09]),
    ball([0.035, 0.228, 0.236], stripe, [0, 0.005, -0.012]),
  );
  return group;
}

export function createWorkspace(): Workspace {
  const surroundings = new Group();
  const workstation = new Group();
  const deskAndObjects = new Group();
  const monitorWall = createMonitorWall();
  const floorObjects = new Group();
  const hologram = createHologram();
  const windows = WINDOW_SPOTS.map(createHologramWindow);

  monitorWall.group.position.set(DESK_CENTRE_X, DESK_TOP, 1.12);
  floorObjects.add(mergeMeshes(createPlant()), mergeMeshes(createHelmet()));
  hologram.group.position.copy(HOLOGRAM_SPOT);
  surroundings.add(floorObjects, hologram.group);
  deskAndObjects.add(
    mergeMeshes(createStandingDesk()),
    createKeyboard(),
    createMug(),
    monitorWall.group,
  );
  workstation.add(deskAndObjects, ...windows);

  return {
    surroundings,
    workstation,
    update: ({ seconds, secondsTyping, deskArrival, routine }) => {
      const deskSize = popSize(deskArrival, 0);
      showAtSize(deskAndObjects, deskSize);
      deskAndObjects.position.z = (1 - deskSize) * ARRIVES_FROM_BEHIND;
      showAtSize(monitorWall.group, popSize(deskArrival, 0.2));
      monitorWall.update(secondsTyping, popSize(deskArrival, 0.55));
      showAtSize(floorObjects, popSize(deskArrival, 0.4));

      showAtSize(hologram.group, popSize(deskArrival, 0.55));
      hologram.update(seconds, routine.shaping, routine.stretch);
      windows.forEach((window, index) => {
        const { travelled, size } = routine.windows[index];
        showAtSize(window, size * 1.25);
        window.position.lerpVectors(
          WINDOW_START,
          WINDOW_SPOTS[index],
          travelled,
        );
        window.position.y += Math.sin(seconds * 1.4 + index * 2) * 0.015;
        window.rotation.y = -0.35 * travelled;
      });
    },
  };
}
