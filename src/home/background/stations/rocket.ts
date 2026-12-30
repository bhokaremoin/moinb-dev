import {
  ConeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";

import { mergeMeshes } from "../../scene-kit/merge-meshes";
import {
  ball,
  cylinder,
  glowing,
  limb,
  matte,
  metal,
  roundedBox,
  showAtSize,
  stretchBetween,
} from "../../scene-kit/mesh-builders";
import type { Launch } from "../background-timeline";

const COLORS = {
  body: "#aeb8d0",
  dark: "#39415a",
  joint: "#1d212c",
  accent: "#3f5be0",
  trim: "#d9a24a",
  light: "#4cc4ff",
  flame: "#8fd8ff",
  smoke: "#c9d1e4",
};
const PAD_TOP = 0.16;
const TOWER_X = -0.62;
const TOWER_HEIGHT = 2.3;
const FIN_COUNT = 4;
const SMOKE_PUFFS = 12;
const SECONDS_PER_PUFF = 1.8;

export type RocketModel = {
  group: Group;
  /** `climbHeight` is how high the rocket is when it is out of sight. */
  update: (seconds: number, launch: Launch, climbHeight: number) => void;
};

function createRocketBody(): Group {
  const group = new Group();
  const body = metal(COLORS.body, 0.32);
  const dark = metal(COLORS.dark);
  const accent = metal(COLORS.accent);
  const outline = [
    [0, 2.35],
    [0.05, 2.28],
    [0.13, 2.08],
    [0.2, 1.8],
    [0.235, 1.5],
    [0.24, 1.1],
    [0.235, 0.55],
    [0.2, 0.3],
    [0, 0.3],
  ].map(([radius, y]) => new Vector2(radius, y));
  const hull = new Mesh(new LatheGeometry(outline.reverse(), 40), body);
  const nose = new Mesh(
    new LatheGeometry(
      [
        [0.142, 2.06],
        [0.057, 2.29],
        [0, 2.37],
      ].map(([radius, y]) => new Vector2(radius, y)),
      32,
    ),
    accent,
  );
  group.add(
    hull,
    nose,
    cylinder(0.247, 0.07, accent, [0, 1.12, 0]),
    cylinder(0.25, 0.02, metal(COLORS.trim, 0.3), [0, 1.06, 0]),
    cylinder(0.244, 0.05, dark, [0, 0.62, 0]),
    cylinder(0.12, 0.16, dark, [0, 0.24, 0]),
  );

  const porthole = cylinder(
    0.075,
    0.03,
    glowing(COLORS.light, 1),
    [0, 1.52, 0.225],
  );
  const portholeRim = new Mesh(new TorusGeometry(0.083, 0.018, 10, 32), dark);
  porthole.rotation.x = Math.PI / 2;
  portholeRim.position.set(0, 1.52, 0.238);
  group.add(porthole, portholeRim);

  for (let index = 0; index < FIN_COUNT; index++) {
    const fin = new Group();
    const blade = roundedBox(
      [0.24, 0.42, 0.035],
      0.015,
      accent,
      [0.31, 0.42, 0],
    );
    blade.rotation.z = 0.4;
    const nozzle = cylinder(
      0.055,
      0.12,
      metal(COLORS.joint, 0.5),
      [0.13, 0.22, 0],
    );
    fin.rotation.y = ((index + 0.5) / FIN_COUNT) * Math.PI * 2;
    fin.add(blade, nozzle);
    group.add(fin);
  }
  return mergeMeshes(group);
}

function createTower(): Group {
  const group = new Group();
  const steel = metal(COLORS.dark);
  const light = glowing(COLORS.light, 1);
  const half = 0.13;
  const corners = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  group.add(
    cylinder(0.5, PAD_TOP, metal(COLORS.body, 0.4), [0, PAD_TOP / 2, 0]),
  );
  const levels = 7;
  corners.forEach(([x, z], index) => {
    const [nextX, nextZ] = corners[(index + 1) % corners.length];
    group.add(
      roundedBox([0.035, TOWER_HEIGHT, 0.035], 0.01, steel, [
        TOWER_X + x,
        TOWER_HEIGHT / 2,
        z,
      ]),
    );
    for (let level = 0; level < levels; level++) {
      const y = 0.15 + (level * (TOWER_HEIGHT - 0.2)) / levels;
      const from = new Vector3(TOWER_X + x, y, z);
      const to = new Vector3(TOWER_X + nextX, y + 0.3, nextZ);
      const brace = limb(from.distanceTo(to), 0.01, steel);
      stretchBetween(brace, from, to);
      group.add(brace);
    }
  });
  for (const y of [0.95, 1.85]) {
    group.add(roundedBox([0.3, 0.05, 0.1], 0.015, steel, [-0.38, y, 0]));
  }
  group.add(ball([0.035, 0.035, 0.035], light, [TOWER_X, TOWER_HEIGHT, 0]));
  return mergeMeshes(group);
}

function createSmoke() {
  const material = matte(COLORS.smoke, 1);
  Object.assign(material, {
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const puffs = Array.from({ length: SMOKE_PUFFS }, () => {
    const puff = new Group();
    puff.add(ball([1, 0.8, 1], material, [0, 0, 0]));
    return puff;
  });
  return {
    puffs,
    update: (seconds: number, strength: number) => {
      puffs.forEach((puff, index) => {
        const age = (seconds / SECONDS_PER_PUFF + index / SMOKE_PUFFS) % 1;
        const angle = index * 2.4;
        const distance = 0.2 + age * 0.85;
        puff.position.set(
          Math.cos(angle) * distance,
          0.18 + age * 0.3,
          Math.sin(angle) * distance * 0.6,
        );
        showAtSize(puff, Math.sin(age * Math.PI) * 0.24 * strength);
      });
    },
  };
}

export function createRocketModel(): RocketModel {
  const group = new Group();
  const rocket = new Group();
  const smoke = createSmoke();
  const flame = new Group();
  const flameCone = new Mesh(
    new ConeGeometry(0.13, 0.8, 24),
    new MeshBasicMaterial({
      color: COLORS.flame,
      transparent: true,
      opacity: 0.85,
    }),
  );
  flameCone.rotation.x = Math.PI;
  flameCone.position.y = -0.24;
  flame.add(flameCone);
  rocket.add(createRocketBody(), flame);
  group.add(createTower(), rocket, ...smoke.puffs);

  return {
    group,
    update: (seconds, { climbed, thrust, size }, climbHeight) => {
      showAtSize(rocket, size);
      rocket.position.y = PAD_TOP + climbed * climbHeight;
      rocket.rotation.y = 0.4 + climbed * 1.2;
      showAtSize(flame, thrust * (0.9 + Math.sin(seconds * 38) * 0.1));
      const smokeStrength = thrust * Math.max(1 - climbed * 4, 0);
      smoke.update(seconds, smokeStrength);
    },
  };
}
