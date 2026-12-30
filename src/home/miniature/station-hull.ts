import {
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";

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
  solar: "#2b4fc0",
  boom: "#e0a566",
  line: "#5b7cff",
  lamp: "#dfe9ff",
};
const SIDES = 8;
const SIDE_ANGLE = (Math.PI * 2) / SIDES;
/** The five sides behind Jarvis. The front three are cut away, so visitors can look in. */
const WALL_SIDES = [-2, -1, 0, 1, 2];
const WALL = { distance: 1.94, width: 1.62, height: 2.62, thickness: 0.09 };
const FLOOR_BOTTOM = -0.18;
/** The roof meets the corners of the walls, which are further out than their middles. */
const DOME = { radius: 2.19, height: 0.95, bottom: WALL.height };
/** The beam behind the roof that carries the solar panels. */
const TRUSS = { y: 2.92, z: -2.4, reach: 3.2 };
const PANEL = { width: 0.56, length: 1.3, gap: 0.16 };
const PANEL_COLUMNS = [2.27, 2.92];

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

/** A point on the dome, `turn` sides round from the back and `climb` of the way (0 to 1) up. */
function onDome(turn: number, climb: number): Vector3 {
  const angle = Math.PI + turn * SIDE_ANGLE;
  const distance = Math.cos((climb * Math.PI) / 2) * DOME.radius;
  return new Vector3(
    Math.sin(angle) * distance,
    DOME.bottom + Math.sin((climb * Math.PI) / 2) * DOME.height,
    Math.cos(angle) * distance,
  );
}

/** A rounded roof over the back of the room, open at the front like the walls. */
function createDome(): Group {
  const dome = new Group();
  const shell = metal(COLORS.shell, 0.5);
  Object.assign(shell, { flatShading: true, side: DoubleSide });
  const roof = new Mesh(
    new SphereGeometry(
      1,
      WALL_SIDES.length,
      4,
      (Math.PI * 3) / 2 - (WALL_SIDES.length / 2) * SIDE_ANGLE,
      WALL_SIDES.length * SIDE_ANGLE,
      0,
      Math.PI / 2,
    ),
    shell,
  );
  roof.scale.set(DOME.radius, DOME.height, DOME.radius);
  roof.position.y = DOME.bottom;
  dome.add(roof);

  const rib = metal(COLORS.frame);
  for (const turn of [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]) {
    const points = [0, 0.25, 0.5, 0.75, 1].map((climb) => onDome(turn, climb));
    dome.add(
      new Mesh(
        new TubeGeometry(new CatmullRomCurve3(points), 16, 0.045, 8),
        rib,
      ),
    );
  }

  const top = DOME.bottom + DOME.height;
  const dish = new Mesh(
    new CylinderGeometry(0.24, 0.05, 0.11, 24),
    metal(COLORS.shell, 0.4),
  );
  dish.position.set(0, top + 0.34, 0.04);
  dish.rotation.x = 0.9;
  dome.add(
    cylinder(0.3, 0.12, rib, [0, top, 0]),
    cylinder(0.025, 0.4, rib, [0, top + 0.18, 0]),
    dish,
  );
  return mergeMeshes(dome);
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

/** One long solar panel, standing on the truss. */
function createSolarPanel(): Group {
  const { width, length, gap } = PANEL;
  const panel = new Group();
  const frame = metal(COLORS.frame);
  const solar = metal(COLORS.solar, 0.3);
  const cellLine = glowing(COLORS.line, 0.6);
  const middle = gap + length / 2;
  panel.add(
    roundedBox([width, length, 0.03], 0.012, solar, [0, middle, 0]),
    roundedBox([width + 0.05, 0.05, 0.05], 0.01, frame, [0, gap, 0]),
    roundedBox([width + 0.05, 0.05, 0.05], 0.01, frame, [0, gap + length, 0]),
    cylinder(0.022, gap + length, metal(COLORS.boom), [
      0,
      (gap + length) / 2,
      0.03,
    ]),
  );
  const rows = 7;
  for (let row = 1; row < rows; row++) {
    const y = gap + (row / rows) * length;
    panel.add(
      roundedBox([width - 0.03, 0.01, 0.01], 0.002, cellLine, [0, y, 0.018]),
    );
  }
  for (const x of [-width / 4, width / 4]) {
    panel.add(
      roundedBox([0.01, length - 0.03, 0.01], 0.002, cellLine, [
        x,
        middle,
        0.018,
      ]),
    );
  }
  return mergeMeshes(panel);
}

/** A beam behind the roof with rows of solar panels above and below both of its ends. */
function createSolarArray() {
  const array = new Group();
  const frame = metal(COLORS.frame);
  const beam = cylinder(0.07, TRUSS.reach * 2, frame, [0, 0, 0]);
  beam.rotation.z = Math.PI / 2;
  array.add(beam);

  const columns = [-1, 1].flatMap((side) =>
    PANEL_COLUMNS.map((distance) => {
      const upper = createSolarPanel();
      const lower = createSolarPanel();
      lower.rotation.z = Math.PI;
      const column = new Group();
      column.position.x = side * distance;
      column.add(cylinder(0.1, 0.22, frame, [0, 0, 0]), upper, lower);
      array.add(column);
      return column;
    }),
  );
  array.position.set(0, TRUSS.y, TRUSS.z);
  return { array, columns };
}

/** The orbiting research station round Jarvis's lab, cut open at the front. */
export function createStationHull(): StationHull {
  const group = new Group();
  const { array, columns } = createSolarArray();
  const beacon = glowing("#ff8f6b", 1);
  group.add(
    createWalls(),
    createDome(),
    createUnderside(),
    createSideModule(-1, 0.72),
    createSideModule(1, 0.72),
    array,
    ball([0.04, 0.04, 0.04], beacon, [0, DOME.bottom + DOME.height + 0.52, 0]),
  );
  group.position.z = -0.08;

  return {
    group,
    update: (seconds) => {
      // All panels turn together, as if they follow the sun.
      const towardsSun = 0.12 + Math.sin(seconds * 0.15) * 0.3;
      for (const column of columns) column.rotation.y = towardsSun;
      beacon.emissiveIntensity = seconds % 2 < 0.25 ? 1.4 : 0.25;
    },
  };
}
