import {
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  TorusGeometry,
} from "three";

import { cylinder, glowing, metal } from "../scene-kit/mesh-builders";
import { mergeMeshes } from "../scene-kit/merge-meshes";

const COLORS = {
  frame: "#39415a",
  trim: "#aeb8d0",
  glass: "#8fb4ff",
  light: "#4cc4ff",
  shell: "#5b7cff",
};
const RING_COUNT = 4;
const RING_SPACING = 0.36;

export type AiCore = { group: Group; update: (seconds: number) => void };

/** A glass tube with a pulsing mind in the middle: where Jarvis does the thinking. */
export function createAiCore(): AiCore {
  const group = new Group();
  const housing = new Group();
  const frame = metal(COLORS.frame);
  const trim = metal(COLORS.trim, 0.3);
  const light = glowing(COLORS.light, 1);
  housing.add(
    cylinder(0.36, 0.16, frame, [0, 0.08, 0]),
    cylinder(0.3, 0.06, trim, [0, 0.19, 0]),
    cylinder(0.31, 0.02, light, [0, 0.165, 0]),
    cylinder(0.3, 0.06, trim, [0, 1.93, 0]),
    cylinder(0.34, 0.14, frame, [0, 2.02, 0]),
    cylinder(0.31, 0.02, light, [0, 1.95, 0]),
  );

  const glass = new Mesh(
    new CylinderGeometry(0.27, 0.27, 1.72, 32, 1, true),
    new MeshBasicMaterial({
      color: COLORS.glass,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  glass.position.y = 1.06;

  const mind = new Mesh(
    new IcosahedronGeometry(0.12, 1),
    new MeshBasicMaterial({ color: COLORS.light }),
  );
  const shell = new Mesh(
    new IcosahedronGeometry(0.2, 1),
    new MeshBasicMaterial({ color: COLORS.shell, wireframe: true }),
  );
  const ringMaterial = new MeshBasicMaterial({ color: COLORS.shell });
  const rings = Array.from({ length: RING_COUNT }, () => {
    const ring = new Mesh(new TorusGeometry(0.21, 0.009, 6, 40), ringMaterial);
    ring.rotation.x = Math.PI / 2;
    return ring;
  });
  group.add(mergeMeshes(housing), mind, shell, ...rings, glass);

  return {
    group,
    update: (seconds) => {
      const height = 1.06 + Math.sin(seconds * 1.1) * 0.05;
      mind.position.y = height;
      mind.scale.setScalar(1 + Math.sin(seconds * 3.2) * 0.15);
      shell.position.y = height;
      shell.rotation.set(seconds * 0.5, seconds * 0.8, 0);
      const climbed = (seconds * 0.25) % RING_SPACING;
      rings.forEach((ring, index) => {
        ring.position.y = 0.3 + index * RING_SPACING + climbed;
      });
    },
  };
}
