import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  TorusGeometry,
} from "three";

import { cylinder, glowing, metal } from "../scene-kit/mesh-builders";

const COLORS = {
  fill: "#6f8fff",
  lines: "#5580ff",
  ring: "#4cc4ff",
  projector: "#39415a",
};
// Edges flatter than this are part of a curve, not an outline worth drawing.
const OUTLINE_ANGLE = 30;
const ORBIT_RADIUS = 0.36;
const RESTING = { height: 0.46, size: 0.55 };
const RAISED = { height: 1.33, size: 0.75, stretchedSize: 1.2 };

export type Hologram = {
  group: Group;
  /** `raised` lifts it from the projector to Jarvis's hands, `stretch` pulls it bigger (0 to 1). */
  update: (seconds: number, raised: number, stretch: number) => void;
};

function projected(
  geometry: BufferGeometry,
  opacity = 0.32,
  outlineAngle = OUTLINE_ANGLE,
): Group {
  const shape = new Group();
  const fill = new MeshBasicMaterial({
    color: COLORS.fill,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const lines = new LineBasicMaterial({ color: COLORS.lines });
  shape.add(
    new Mesh(geometry, fill),
    new LineSegments(new EdgesGeometry(geometry, outlineAngle), lines),
  );
  return shape;
}

function windowPart(
  [width, height]: [number, number],
  [x, y]: [number, number],
): Group {
  const part = projected(new BoxGeometry(width, height, 0.01), 0.5);
  part.position.set(x, y, 0.022);
  return part;
}

export function createHologramWindow(): Group {
  const group = new Group();
  group.add(
    projected(new BoxGeometry(0.4, 0.28, 0.02)),
    windowPart([0.36, 0.03], [0, 0.105]),
    windowPart([0.15, 0.15], [-0.1, -0.03]),
    windowPart([0.15, 0.03], [0.1, 0.025]),
    windowPart([0.15, 0.03], [0.1, -0.035]),
  );
  return group;
}

export function createHologramCube(): Group {
  return projected(new BoxGeometry(0.17, 0.17, 0.17));
}

function createDatabase(): Group {
  const database = new Group();
  for (const layer of [-1, 0, 1]) {
    const disc = projected(new CylinderGeometry(0.12, 0.12, 0.05, 40));
    disc.position.y = layer * 0.065;
    database.add(disc);
  }
  return database;
}

function createProjector(): Group {
  const projector = new Group();
  const beam = new Mesh(
    new CylinderGeometry(0.24, 0.1, 0.5, 40, 1, true),
    new MeshBasicMaterial({
      color: COLORS.fill,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  beam.position.y = 0.3;
  projector.add(
    cylinder(0.17, 0.04, metal(COLORS.projector), [0, 0.02, 0]),
    cylinder(0.12, 0.012, glowing(COLORS.ring, 1), [0, 0.042, 0]),
    beam,
  );
  return projector;
}

/** A project as a small solar system: a database, an API and a page in orbit round a core. */
export function createHologram(): Hologram {
  const group = new Group();
  const project = new Group();
  const globe = projected(new IcosahedronGeometry(0.24, 1), 0.12, 1);
  const core = new Mesh(
    new IcosahedronGeometry(0.09, 1),
    new MeshBasicMaterial({ color: COLORS.ring }),
  );
  const rings = [0.31, ORBIT_RADIUS].map(
    (radius) =>
      new Mesh(
        new TorusGeometry(radius, 0.006, 8, 72),
        new MeshBasicMaterial({ color: COLORS.ring }),
      ),
  );
  const orbitingPieces = [
    createDatabase(),
    createHologramCube(),
    createHologramWindow(),
  ];
  for (const piece of orbitingPieces) piece.scale.setScalar(0.6);
  project.add(globe, core, ...rings, ...orbitingPieces);
  group.add(createProjector(), project);

  return {
    group,
    update: (seconds, raised, stretch) => {
      const raisedSize = MathUtils.lerp(
        RAISED.size,
        RAISED.stretchedSize,
        stretch,
      );
      project.scale.setScalar(MathUtils.lerp(RESTING.size, raisedSize, raised));
      project.position.y =
        MathUtils.lerp(RESTING.height, RAISED.height, raised) +
        Math.sin(seconds * 1.6) * 0.015;

      globe.rotation.set(0.3, seconds * 0.7, stretch * 1.2);
      core.scale.setScalar(1 + Math.sin(seconds * 4) * 0.12);
      rings[0].rotation.set(seconds * 0.9, seconds * 0.5, 0);
      rings[1].rotation.x = Math.PI / 2;
      orbitingPieces.forEach((piece, index) => {
        const angle =
          seconds * 0.8 + (index / orbitingPieces.length) * Math.PI * 2;
        piece.position.set(
          Math.cos(angle) * ORBIT_RADIUS,
          0,
          Math.sin(angle) * ORBIT_RADIUS,
        );
      });
    },
  };
}
