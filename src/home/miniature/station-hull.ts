import { CylinderGeometry, Group, Mesh, MeshStandardMaterial } from "three";

import { mergeMeshes } from "../scene-kit/merge-meshes";
import {
  ball,
  cylinder,
  glowing,
  metal,
  roundedBox,
} from "../scene-kit/mesh-builders";

const COLORS = {
  shell: "#c3cbe0",
  wall: "#5c6790",
  frame: "#39415a",
  glass: "#0f1b45",
  solar: "#24408f",
  line: "#5b7cff",
  lamp: "#dfe9ff",
};
const SIDES = 8;
const SIDE_ANGLE = (Math.PI * 2) / SIDES;
/** The five sides behind Jarvis. The front three are cut away, so visitors can look in. */
const WALL_SIDES = [-2, -1, 0, 1, 2];
const ROOF_SIDES = [-1, 0, 1];
const WALL = { distance: 1.94, width: 1.62, height: 2.62, thickness: 0.09 };
const FLOOR_BOTTOM = -0.18;

export type StationHull = {
  group: Group;
  update: (seconds: number) => void;
};

/** A part placed against one side of the eight-sided room; side 0 is straight behind Jarvis. */
function onSide(side: number, distance: number, ...parts: Mesh[]): Group {
  const group = new Group();
  const angle = Math.PI + side * SIDE_ANGLE;
  group.position.set(Math.sin(angle) * distance, 0, Math.cos(angle) * distance);
  group.rotation.y = angle + Math.PI;
  group.add(...parts);
  return group;
}

function createWalls(): Group {
  const walls = new Group();
  const shell = metal(COLORS.shell, 0.45);
  const lining = metal(COLORS.wall, 0.6);
  const frame = metal(COLORS.frame);
  const glass = metal(COLORS.glass, 0.12);
  const lightStrip = glowing(COLORS.lamp, 0.9);
  const { distance, width, height, thickness } = WALL;
  for (const side of WALL_SIDES) {
    const middle = height / 2;
    walls.add(
      onSide(
        side,
        distance,
        roundedBox([width, height, thickness], 0.03, lining, [0, middle, 0]),
        roundedBox([width, height + 0.06, 0.07], 0.03, shell, [
          0,
          middle,
          -0.08,
        ]),
        roundedBox([width - 0.3, 0.035, 0.03], 0.01, lightStrip, [
          0,
          height - 0.12,
          0.055,
        ]),
        roundedBox([0.09, height + 0.1, 0.2], 0.03, shell, [
          width / 2,
          middle,
          -0.02,
        ]),
        roundedBox([0.09, height + 0.1, 0.2], 0.03, shell, [
          -width / 2,
          middle,
          -0.02,
        ]),
      ),
    );
    if (Math.abs(side) === 2) {
      walls.add(
        onSide(
          side,
          distance,
          roundedBox([0.96, 0.96, 0.05], 0.12, frame, [0, 1.65, 0.04]),
          roundedBox([0.8, 0.8, 0.05], 0.09, glass, [0, 1.65, 0.06]),
        ),
      );
    }
  }
  return mergeMeshes(walls);
}

function createRoof(): Group {
  const roof = new Group();
  const shell = metal(COLORS.shell, 0.45);
  const frame = metal(COLORS.frame);
  const solar = metal(COLORS.solar, 0.25);
  const top = WALL.height + 0.06;
  for (const side of ROOF_SIDES) {
    roof.add(
      onSide(
        side,
        WALL.distance - 0.34,
        roundedBox([1.44, 0.09, 0.86], 0.04, shell, [0, top, 0]),
        roundedBox([1.1, 0.03, 0.56], 0.01, solar, [0, top + 0.06, 0]),
      ),
    );
  }
  const mast = cylinder(0.022, 0.62, frame, [-0.95, top + 0.34, -1.3]);
  const dish = new Mesh(
    new CylinderGeometry(0.24, 0.05, 0.11, 24),
    metal(COLORS.shell, 0.4),
  );
  dish.position.set(-0.95, top + 0.42, -1.2);
  dish.rotation.x = 0.9;
  roof.add(mast, dish);
  return mergeMeshes(roof);
}

/** Under the floor: the machinery deck, narrowing to where the cable leaves. */
function createUnderside(): Group {
  const underside = new Group();
  const shell = metal(COLORS.shell, 0.45);
  const frame = metal(COLORS.frame);
  const windows = glowing(COLORS.lamp, 0.85);
  const section = (
    topRadius: number,
    bottomRadius: number,
    height: number,
    top: number,
    material: MeshStandardMaterial,
  ) => {
    const mesh = new Mesh(
      new CylinderGeometry(topRadius, bottomRadius, height, SIDES),
      material,
    );
    mesh.position.y = top - height / 2;
    mesh.rotation.y = SIDE_ANGLE / 2;
    return mesh;
  };
  const flat = [
    section(2.0, 1.94, 0.24, FLOOR_BOTTOM, shell),
    section(1.8, 1.0, 0.36, FLOOR_BOTTOM - 0.24, frame),
    section(1.0, 0.92, 0.16, FLOOR_BOTTOM - 0.6, shell),
  ];
  for (const mesh of flat) {
    (mesh.material as MeshStandardMaterial).flatShading = true;
  }
  underside.add(...flat);
  for (const side of [-1, 0, 1]) {
    for (const x of [-0.45, -0.15, 0.15, 0.45]) {
      const lit = roundedBox([0.17, 0.07, 0.02], 0.008, windows, [
        x,
        FLOOR_BOTTOM - 0.12,
        0,
      ]);
      const angle = side * SIDE_ANGLE;
      const place = new Group();
      place.rotation.y = angle;
      lit.position.z = 1.835;
      place.add(lit);
      underside.add(place);
    }
  }
  return mergeMeshes(underside);
}

/** A round module docked to the side of the room. `direction` is -1 for left, 1 for right. */
function createSideModule(direction: -1 | 1, length: number): Group {
  const sideModule = new Group();
  const shell = metal(COLORS.shell, 0.42);
  const frame = metal(COLORS.frame);
  const windows = glowing(COLORS.lamp, 0.9);
  const lyingDown = (radius: number, size: number, x: number, dark = false) => {
    const mesh = cylinder(radius, size, dark ? frame : shell, [
      direction * x,
      0,
      0,
    ]);
    mesh.rotation.z = Math.PI / 2;
    return mesh;
  };
  const start = 2.02;
  sideModule.add(
    lyingDown(0.4, 0.2, start, true),
    lyingDown(0.56, length, start + 0.1 + length / 2),
    lyingDown(0.575, 0.06, start + 0.24, true),
    lyingDown(0.575, 0.06, start + length - 0.04, true),
    lyingDown(0.38, 0.16, start + 0.16 + length, true),
  );
  const windowCount = Math.floor((length - 0.4) / 0.24);
  for (let index = 0; index < windowCount; index++) {
    const x = start + 0.44 + index * 0.24;
    sideModule.add(
      ball([0.065, 0.065, 0.03], windows, [direction * x, 0.12, 0.545]),
    );
  }
  sideModule.position.set(0, 1.0, -0.72);
  return mergeMeshes(sideModule);
}

/** Solar panels above and below the end of the right module. */
function createSolarWing(): Group {
  const wing = new Group();
  const frame = metal(COLORS.frame);
  const solar = metal(COLORS.solar, 0.25);
  const cellLine = glowing(COLORS.line, 0.55);
  wing.add(cylinder(0.035, 3.7, frame, [0, 0, 0]));
  for (const direction of [-1, 1]) {
    const middle = direction * 1.12;
    wing.add(
      roundedBox([0.7, 1.42, 0.03], 0.012, solar, [0, middle, 0.02]),
      roundedBox([0.75, 0.05, 0.05], 0.01, frame, [0, middle - 0.72, 0.02]),
      roundedBox([0.75, 0.05, 0.05], 0.01, frame, [0, middle + 0.72, 0.02]),
    );
    for (const y of [-0.42, -0.14, 0.14, 0.42]) {
      wing.add(
        roundedBox([0.68, 0.008, 0.01], 0.002, cellLine, [0, middle + y, 0.04]),
      );
    }
  }
  return mergeMeshes(wing);
}

/** The orbiting research station round Jarvis's lab, cut open at the front. */
export function createStationHull(): StationHull {
  const group = new Group();
  const wing = createSolarWing();
  wing.position.set(2.98, 1.0, -0.72);
  wing.scale.setScalar(0.85);
  const beacon = glowing("#ff8f6b", 1);
  group.add(
    createWalls(),
    createRoof(),
    createUnderside(),
    createSideModule(-1, 0.72),
    createSideModule(1, 0.72),
    wing,
    ball([0.04, 0.04, 0.04], beacon, [-0.95, WALL.height + 0.72, -1.3]),
  );
  group.position.z = -0.08;

  return {
    group,
    update: (seconds) => {
      wing.rotation.y = -0.45 + Math.sin(seconds * 0.12) * 0.25;
      beacon.emissiveIntensity = seconds % 2 < 0.25 ? 1.4 : 0.25;
    },
  };
}
