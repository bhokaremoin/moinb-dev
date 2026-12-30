import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
  Vector3,
} from "three";

import {
  ball,
  glowing,
  limb,
  stretchBetween,
} from "../scene-kit/mesh-builders";
import { mergeMeshes } from "../scene-kit/merge-meshes";

const COLORS = {
  floor: "#2f3760",
  step: "#4a5690",
  line: "#5b7cff",
  pulse: "#4cc4ff",
};
const SIDES = 8;
// Turns the octagon so that a flat side, not a corner, faces the visitor.
const FLAT_SIDE_FORWARD = Math.PI / SIDES;
const SECONDS_PER_PULSE = 3.2;

const point = (x: number, z: number) => new Vector3(x, 0.008, z);

/** Cables in the floor. Data travels along each one from its first point to its last. */
const CABLES: Vector3[][] = [
  [point(-1.35, -0.6), point(-1.35, 0.05), point(-1.0, 0.4), point(-0.3, 0.4)],
  [point(-1.3, 0.75), point(-1.0, 1.05), point(-0.25, 1.05)],
  [point(-0.2, 0.95), point(0.25, 0.95), point(0.7, 0.5)],
  [point(1.45, -0.6), point(1.45, 0.2), point(1.1, 0.55), point(0.8, 0.55)],
  [point(0.35, 1.6), point(0.35, 1.2), point(0.8, 0.75)],
];

export type LabFloor = {
  group: Group;
  /** `poweredOn` (0 to 1) fades in the light running through the cables. */
  update: (seconds: number, poweredOn: number) => void;
};

function octagon(radius: number, height: number, top: number, color: string) {
  const slab = new Mesh(
    new CylinderGeometry(radius, radius, height, SIDES),
    new MeshStandardMaterial({ color, roughness: 0.6, flatShading: true }),
  );
  slab.position.set(0, top - height / 2, 0);
  slab.rotation.y = FLAT_SIDE_FORWARD;
  slab.receiveShadow = true;
  return slab;
}

function pointAlong(cable: Vector3[], share: number): Vector3 {
  const lengths = cable
    .slice(1)
    .map((corner, index) => corner.distanceTo(cable[index]));
  let remaining = share * lengths.reduce((total, length) => total + length, 0);
  for (const [index, length] of lengths.entries()) {
    if (remaining <= length) {
      return cable[index].clone().lerp(cable[index + 1], remaining / length);
    }
    remaining -= length;
  }
  return cable[cable.length - 1].clone();
}

export function createLabFloor(): LabFloor {
  const group = new Group();
  const lineLight = glowing(COLORS.line, 0.8);
  const lines = new Group();
  for (const radius of [1.93, 1.5]) {
    const ring = new Mesh(
      new TorusGeometry(radius, 0.011, 6, SIDES),
      lineLight,
    );
    ring.rotation.set(Math.PI / 2, 0, FLAT_SIDE_FORWARD);
    lines.add(ring);
  }
  for (const cable of CABLES) {
    cable.slice(1).forEach((corner, index) => {
      const length = corner.distanceTo(cable[index]);
      const segment = limb(length, 0.009, lineLight);
      stretchBetween(segment, cable[index], corner);
      lines.add(segment);
    });
  }

  const pulseLight = glowing(COLORS.pulse, 1.4);
  const pulses = CABLES.map(() =>
    ball([0.034, 0.02, 0.034], pulseLight, [0, 0, 0]),
  );
  group.position.z = -0.08;
  group.add(
    octagon(1.98, 0.1, 0, COLORS.floor),
    octagon(2.06, 0.08, -0.1, COLORS.step),
    mergeMeshes(lines),
    ...pulses,
  );

  return {
    group,
    update: (seconds, poweredOn) => {
      lineLight.emissiveIntensity = 0.25 + poweredOn * 0.6;
      pulses.forEach((pulse, index) => {
        const share = (seconds / SECONDS_PER_PULSE + index * 0.37) % 1;
        pulse.visible = poweredOn > 0.9;
        pulse.position.copy(pointAlong(CABLES[index], share));
      });
    },
  };
}
