import { Group } from "three";

import { createHologram, type Hologram } from "./hologram";
import { ball, cylinder, limb, matte, roundedBox } from "./mesh-builders";

const DESK_TOP = 0.92;

const COLORS = {
  plinth: "#7f95f7",
  wood: "#d9a877",
  metal: "#c9cfdd",
  metalDark: "#5a6275",
  screen: "#9fb2ff",
  chair: "#39415a",
  pot: "#f2f3f7",
  leaf: "#2fa86a",
  helmet: "#1b1e26",
  helmetVisor: "#4c5a86",
  helmetStripe: "#a6e22e",
};

export type Workspace = {
  group: Group;
  updateHologram: Hologram["update"];
};

function createDesk(): Group {
  const group = new Group();
  const wood = matte(COLORS.wood, 0.6);
  const legs = matte(COLORS.metalDark);
  group.add(roundedBox([2.2, 0.09, 0.95], 0.04, wood, [0, 0.875, 0.9]));
  for (const x of [-0.98, 0.98]) {
    for (const z of [0.52, 1.28]) {
      group.add(cylinder(0.035, 0.84, legs, [x, 0.42, z]));
    }
  }
  return group;
}

function createLaptop(): Group {
  const group = new Group();
  const shell = matte(COLORS.metal, 0.4);
  const glow = matte(COLORS.screen);
  glow.emissive.set(COLORS.screen);
  glow.emissiveIntensity = 0.9;

  const lid = new Group();
  lid.position.set(0, 0.03, 0.2);
  lid.rotation.x = 0.3;
  lid.add(
    roundedBox([0.7, 0.46, 0.03], 0.015, shell, [0, 0.23, 0]),
    roundedBox([0.63, 0.39, 0.006], 0.003, glow, [0, 0.235, -0.016]),
    ball([0.045, 0.045, 0.008], glow, [0, 0.24, 0.016]),
  );
  group.position.set(0, DESK_TOP, 0.84);
  group.add(roundedBox([0.7, 0.035, 0.44], 0.015, shell, [0, 0.018, 0]), lid);
  return group;
}

function createChair(): Group {
  const group = new Group();
  const cushion = matte(COLORS.chair);
  const metal = matte(COLORS.metalDark);
  group.add(
    roundedBox([0.76, 0.13, 0.7], 0.06, cushion, [0, 0.52, -0.02]),
    roundedBox([0.7, 0.72, 0.12], 0.06, cushion, [0, 1.0, -0.42]),
    cylinder(0.05, 0.42, metal, [0, 0.26, -0.02]),
    cylinder(0.32, 0.05, metal, [0, 0.03, -0.02]),
  );
  return group;
}

function createPlant(): Group {
  const group = new Group();
  const leaf = matte(COLORS.leaf);
  group.position.set(1.12, 0, -0.3);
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
  group.position.set(0.92, DESK_TOP, 0.58);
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
  group.position.set(-0.78, DESK_TOP + 0.2, 0.98);
  group.rotation.y = 0.2;
  group.add(
    ball([0.2, 0.22, 0.24], shell, [0, 0, 0]),
    ball([0.186, 0.125, 0.212], visor, [0, 0.03, 0.04]),
    roundedBox([0.3, 0.12, 0.27], 0.058, shell, [0, -0.14, 0.09]),
    ball([0.035, 0.228, 0.236], stripe, [0, 0.005, -0.012]),
  );
  return group;
}

export function createWorkspace(): Workspace {
  const group = new Group();
  const hologram = createHologram();
  hologram.group.position.set(0.84, DESK_TOP, 1.06);

  group.add(
    cylinder(1.62, 0.12, matte(COLORS.plinth), [0, -0.06, 0.35]),
    createDesk(),
    createLaptop(),
    createChair(),
    createPlant(),
    createMug(),
    createHelmet(),
    hologram.group,
  );

  return { group, updateHologram: hologram.update };
}
