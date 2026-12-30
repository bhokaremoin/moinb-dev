import {
  ExtrudeGeometry,
  Group,
  MathUtils,
  Mesh,
  Path,
  Shape,
  TorusGeometry,
} from "three";

import { mergeMeshes } from "../../scene-kit/merge-meshes";
import {
  cylinder,
  glowing,
  metal,
  roundedBox,
} from "../../scene-kit/mesh-builders";

const LENGTH = 3.2;
const DEPTH = 1.3;
const FAN_PLACES = [-1.02, 0, 1.02];
const FAN_RADIUS = 0.45;
const BLADES_PER_FAN = 9;
const FIN_COUNT = 34;
const COLORS = {
  shroud: "#39415a",
  dark: "#1d212c",
  board: "#24408f",
  plate: "#aeb8d0",
  accent: "#3f5be0",
  trim: "#d9a24a",
  light: "#4cc4ff",
};
/** Height of each layer when the card is whole, and when it is opened up. */
const LAYER_HEIGHTS = {
  backplate: { closed: -0.2, opened: -0.95 },
  board: { closed: -0.13, opened: -0.4 },
  cooler: { closed: 0.08, opened: 0.3 },
  shroud: { closed: 0.32, opened: 1.05 },
};

export type GraphicsCardModel = {
  group: Group;
  /** `opened` goes from 0, one solid card, to 1, its layers floating apart. */
  update: (seconds: number, opened: number) => void;
};

function createBackplate(): Group {
  const group = new Group();
  const plate = metal(COLORS.plate, 0.3);
  group.add(roundedBox([LENGTH, 0.05, DEPTH], 0.02, plate, [0, 0, 0]));
  for (const x of [-1.2, -0.95, -0.7]) {
    group.add(
      roundedBox([0.08, 0.06, 0.8], 0.02, metal(COLORS.dark), [x, 0, 0]),
    );
  }
  return mergeMeshes(group);
}

function createBoard(): Group {
  const group = new Group();
  const board = metal(COLORS.board, 0.6);
  const chip = metal(COLORS.dark, 0.45);
  const plate = metal(COLORS.plate, 0.25);
  const trim = metal(COLORS.trim, 0.3);
  group.add(
    roundedBox([LENGTH - 0.08, 0.04, DEPTH - 0.06], 0.012, board, [0, 0, 0]),
    roundedBox([0.66, 0.05, 0.66], 0.012, chip, [0, 0.04, 0]),
    roundedBox([0.44, 0.05, 0.44], 0.012, plate, [0, 0.08, 0]),
    roundedBox([0.9, 0.03, 0.14], 0.008, trim, [-0.5, 0, DEPTH / 2]),
  );
  for (const [x, z] of [
    [-0.55, -0.35],
    [-0.55, 0],
    [-0.55, 0.35],
    [0.55, -0.35],
    [0.55, 0],
    [0.55, 0.35],
    [-0.18, -0.5],
    [0.18, -0.5],
  ]) {
    group.add(roundedBox([0.2, 0.05, 0.24], 0.01, chip, [x, 0.04, z]));
  }
  for (let index = 0; index < 7; index++) {
    const z = -0.48 + index * 0.16;
    group.add(
      roundedBox([0.12, 0.09, 0.12], 0.015, plate, [0.95, 0.05, z]),
      cylinder(0.045, 0.12, trim, [1.18, 0.07, z]),
    );
  }
  return mergeMeshes(group);
}

function createCooler(): Group {
  const group = new Group();
  const fin = metal(COLORS.plate, 0.35);
  const pipe = metal(COLORS.trim, 0.3);
  for (let index = 0; index < FIN_COUNT; index++) {
    const x = MathUtils.lerp(-1.48, 1.48, index / (FIN_COUNT - 1));
    group.add(roundedBox([0.022, 0.26, DEPTH - 0.14], 0.006, fin, [x, 0, 0]));
  }
  for (const z of [-0.4, -0.14, 0.14, 0.4]) {
    const heatPipe = cylinder(0.04, LENGTH - 0.08, pipe, [0, -0.04, z]);
    heatPipe.rotation.z = Math.PI / 2;
    group.add(heatPipe);
  }
  return mergeMeshes(group);
}

function createShroudFrame(): Group {
  const group = new Group();
  const outline = new Shape();
  const halfLength = LENGTH / 2;
  const halfDepth = DEPTH / 2;
  const cut = 0.16;
  outline.moveTo(-halfLength + cut, -halfDepth);
  outline.lineTo(halfLength - cut, -halfDepth);
  outline.lineTo(halfLength, -halfDepth + cut);
  outline.lineTo(halfLength, halfDepth - cut);
  outline.lineTo(halfLength - cut, halfDepth);
  outline.lineTo(-halfLength + cut, halfDepth);
  outline.lineTo(-halfLength, halfDepth - cut);
  outline.lineTo(-halfLength, -halfDepth + cut);
  for (const x of FAN_PLACES) {
    outline.holes.push(
      new Path().absarc(x, 0, FAN_RADIUS + 0.03, 0, Math.PI * 2, true),
    );
  }
  const frame = new Mesh(
    new ExtrudeGeometry(outline, {
      depth: 0.16,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 2,
      curveSegments: 32,
    }),
    metal(COLORS.shroud),
  );
  frame.rotation.x = -Math.PI / 2;
  frame.position.y = -0.08;
  group.add(frame);

  const accent = metal(COLORS.accent);
  const light = glowing(COLORS.light, 0.9);
  for (const x of [-0.51, 0.51]) {
    for (const side of [-1, 1]) {
      const stripe = roundedBox([0.07, 0.03, 0.26], 0.012, accent, [
        x,
        0.11,
        side * 0.48,
      ]);
      stripe.rotation.y = side * 0.5;
      group.add(stripe);
    }
  }
  for (const x of FAN_PLACES) {
    const ring = new Mesh(
      new TorusGeometry(FAN_RADIUS + 0.035, 0.012, 6, 48),
      light,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 0.1, 0);
    group.add(ring);
  }
  return mergeMeshes(group);
}

function createFan(x: number): Group {
  const fan = new Group();
  const blade = metal(COLORS.dark, 0.5);
  fan.add(
    cylinder(0.13, 0.12, blade, [0, 0, 0]),
    cylinder(0.075, 0.13, metal(COLORS.plate, 0.3), [0, 0, 0]),
  );
  for (let index = 0; index < BLADES_PER_FAN; index++) {
    const spoke = new Group();
    const surface = roundedBox([0.33, 0.014, 0.17], 0.006, blade, [0.27, 0, 0]);
    surface.rotation.x = 0.6;
    spoke.rotation.y = (index / BLADES_PER_FAN) * Math.PI * 2;
    spoke.add(surface);
    fan.add(spoke);
  }
  mergeMeshes(fan);
  fan.position.x = x;
  return fan;
}

export function createGraphicsCardModel(): GraphicsCardModel {
  const group = new Group();
  const fans = FAN_PLACES.map(createFan);
  const shroud = new Group();
  shroud.add(createShroudFrame(), ...fans);
  const layers = {
    backplate: createBackplate(),
    board: createBoard(),
    cooler: createCooler(),
    shroud,
  };
  group.add(...Object.values(layers));

  return {
    group,
    update: (seconds, opened) => {
      for (const name of Object.keys(layers) as (keyof typeof layers)[]) {
        const { closed, opened: openedHeight } = LAYER_HEIGHTS[name];
        layers[name].position.y = MathUtils.lerp(closed, openedHeight, opened);
      }
      for (const fan of fans) fan.rotation.y = -seconds * 2.2;
      group.rotation.set(0.62, -0.55 + opened * 0.35, 0.06);
    },
  };
}
