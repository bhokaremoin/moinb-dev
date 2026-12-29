import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
} from "three";

import { cylinder, glowing, metal } from "./mesh-builders";

const COLORS = { fill: "#6f8fff", lines: "#5580ff", projector: "#39415a" };
// Edges flatter than this are part of a curve, not an outline worth drawing.
const OUTLINE_ANGLE = 30;

export type Hologram = {
  group: Group;
  /** Sets the size (0 to 1) of each piece and turns the projection. */
  update: (seconds: number, sizeOf: (pieceIndex: number) => number) => void;
};

function projected(geometry: BufferGeometry, y: number, z = 0): Group {
  const shape = new Group();
  const fill = new MeshBasicMaterial({
    color: COLORS.fill,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const lines = new LineBasicMaterial({ color: COLORS.lines });
  shape.position.set(0, y, z);
  shape.add(
    new Mesh(geometry, fill),
    new LineSegments(new EdgesGeometry(geometry, OUTLINE_ANGLE), lines),
  );
  return shape;
}

function browserPart(
  width: number,
  height: number,
  x: number,
  y: number,
): Group {
  const part = projected(new BoxGeometry(width, height, 0.01), y, 0.022);
  part.position.x = x;
  return part;
}

/** The headline as holograms: a database, an API above it, and the page a visitor sees. */
function createPieces(): Group[] {
  const database = new Group();
  for (const layer of [0, 1, 2]) {
    database.add(
      projected(new CylinderGeometry(0.12, 0.12, 0.05, 40), layer * 0.065),
    );
  }
  database.position.y = 0.13;

  const api = new Group();
  api.add(projected(new BoxGeometry(0.14, 0.14, 0.14), 0));
  api.position.y = 0.41;

  const browser = new Group();
  browser.add(
    projected(new BoxGeometry(0.4, 0.28, 0.02), 0),
    browserPart(0.36, 0.03, 0, 0.105),
    browserPart(0.15, 0.15, -0.1, -0.03),
    browserPart(0.15, 0.03, 0.1, 0.025),
    browserPart(0.15, 0.03, 0.1, -0.035),
  );
  browser.position.y = 0.67;
  return [database, api, browser];
}

function createProjector(): Group {
  const projector = new Group();
  const beam = new Mesh(
    new CylinderGeometry(0.2, 0.09, 0.72, 40, 1, true),
    new MeshBasicMaterial({
      color: COLORS.fill,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  beam.position.y = 0.41;
  projector.add(
    cylinder(0.15, 0.04, metal(COLORS.projector), [0, 0.02, 0]),
    cylinder(0.1, 0.012, glowing("#4cc4ff", 1), [0, 0.042, 0]),
    beam,
  );
  return projector;
}

export function createHologram(): Hologram {
  const group = new Group();
  const pieces = createPieces();
  const [database, api, browser] = pieces;
  const restingHeights = pieces.map((piece) => piece.position.y);
  group.add(createProjector(), ...pieces);

  return {
    group,
    update: (seconds, sizeOf) => {
      pieces.forEach((piece, index) => {
        const size = sizeOf(index);
        piece.visible = size > 0;
        piece.scale.setScalar(size);
        piece.position.y =
          restingHeights[index] + Math.sin(seconds * 1.6 + index) * 0.012;
      });
      database.rotation.y = seconds * 0.5;
      api.rotation.set(0.5, seconds * 0.8, 0);
      // The page only sways, so its front stays readable.
      browser.rotation.y = 0.45 + Math.sin(seconds * 0.8) * 0.2;
    },
  };
}
