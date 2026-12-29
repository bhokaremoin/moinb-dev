import { Group } from "three";

import { createHologram } from "./hologram";
import {
  ball,
  cylinder,
  glowing,
  limb,
  matte,
  metal,
  roundedBox,
} from "./mesh-builders";
import { createMonitor, type Monitor } from "./monitor";
import { popSize } from "./performance-timeline";

const DESK_TOP = 1.12;
// The desk reaches further to Jarvis's right, so Jarvis doesn't hide the screens.
const DESK_CENTRE_X = -0.3;
const ARRIVES_FROM_BEHIND = 2.2;

const COLORS = {
  plinth: "#7f95f7",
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
  /** Everything that stays put: the ground, what stands on it and the hologram. */
  surroundings: Group;
  /** Modelled for someone at its origin looking along +z, so it can be turned with them. */
  workstation: Group;
  update: (work: {
    seconds: number;
    secondsTyping: number;
    deskArrival: number;
    pieceSize: (pieceIndex: number) => number;
  }) => void;
};

function createStandingDesk(): Group {
  const group = new Group();
  const frame = metal(COLORS.frame);
  group.add(
    roundedBox([2.1, 0.08, 0.76], 0.035, matte(COLORS.wood, 0.6), [
      DESK_CENTRE_X,
      DESK_TOP - 0.04,
      0.88,
    ]),
  );
  for (const side of [-1, 1]) {
    const x = DESK_CENTRE_X + side * 0.78;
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

function createMonitors(): Monitor[] {
  const placements: { x: number; z: number; turn: number }[] = [
    { x: DESK_CENTRE_X, z: 1.1, turn: 0 },
    { x: DESK_CENTRE_X - 0.72, z: 0.96, turn: 0.42 },
    { x: DESK_CENTRE_X + 0.72, z: 0.96, turn: -0.42 },
  ];
  const contents = ["code", "chart", "code"] as const;
  return placements.map(({ x, z, turn }, index) => {
    const monitor = createMonitor(contents[index]);
    monitor.group.position.set(x, DESK_TOP, z);
    monitor.group.rotation.y = turn;
    return monitor;
  });
}

function createPlant(): Group {
  const group = new Group();
  const leaf = matte(COLORS.leaf);
  group.position.set(1.12, 0, 0.92);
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
  group.position.set(-0.5, DESK_TOP, 0.6);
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
  group.position.set(0.3, 0.19, 1.22);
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
  const monitors = createMonitors();
  const floorObjects = new Group();
  const hologram = createHologram();

  floorObjects.add(createPlant(), createHelmet());
  hologram.group.position.set(-1.12, 0, 0.8);
  surroundings.add(
    cylinder(1.62, 0.12, matte(COLORS.plinth), [0, -0.06, 0.1]),
    floorObjects,
    hologram.group,
  );
  deskAndObjects.add(
    createStandingDesk(),
    createKeyboard(),
    createMug(),
    ...monitors.map((monitor) => monitor.group),
  );
  workstation.add(deskAndObjects);

  function showAtSize(group: Group, size: number) {
    group.visible = size > 0.01;
    group.scale.setScalar(Math.max(size, 0.01));
  }

  return {
    surroundings,
    workstation,
    update: ({ seconds, secondsTyping, deskArrival, pieceSize }) => {
      const deskSize = popSize(deskArrival, 0);
      showAtSize(deskAndObjects, deskSize);
      deskAndObjects.position.z = (1 - deskSize) * ARRIVES_FROM_BEHIND;
      monitors.forEach((monitor, index) => {
        showAtSize(monitor.group, popSize(deskArrival, 0.3 + index * 0.12));
        monitor.update(secondsTyping);
      });
      showAtSize(floorObjects, popSize(deskArrival, 0.4));
      showAtSize(hologram.group, popSize(deskArrival, 0.55));
      hologram.update(seconds, pieceSize);
    },
  };
}
