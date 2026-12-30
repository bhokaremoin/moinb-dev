import { Group, Mesh, TorusGeometry, Vector3 } from "three";

import { createHologramCube } from "./hologram";
import { ball, glowing, metal } from "../scene-kit/mesh-builders";
import { mergeMeshes } from "../scene-kit/merge-meshes";

const COLORS = { shell: "#aeb8d0", ring: "#3f5be0", eye: "#4cc4ff" };
const SECONDS_PER_ROUND_TRIP = 9;

export type DataDrone = { group: Group; update: (seconds: number) => void };

/** A small helper that carries data from one place to another and flies back empty. */
export function createDataDrone(
  from: Vector3,
  to: Vector3,
  startsAfterSeconds: number,
): DataDrone {
  const group = new Group();
  const body = new Group();
  const cube = createHologramCube();
  const ring = new Mesh(
    new TorusGeometry(0.115, 0.016, 8, 32),
    metal(COLORS.ring),
  );
  ring.rotation.x = Math.PI / 2;
  body.add(
    ball([0.08, 0.07, 0.08], metal(COLORS.shell, 0.3), [0, 0, 0]),
    ball([0.034, 0.034, 0.02], glowing(COLORS.eye, 1.2), [0, 0, 0.072]),
    ring,
  );
  cube.position.y = -0.17;
  cube.scale.setScalar(0.65);
  group.add(mergeMeshes(body), cube);

  return {
    group,
    update: (seconds) => {
      const angle =
        ((seconds + startsAfterSeconds) / SECONDS_PER_ROUND_TRIP) * Math.PI * 2;
      const travelled = 0.5 - 0.5 * Math.cos(angle);
      group.position.lerpVectors(from, to, travelled);
      group.position.y +=
        Math.sin(travelled * Math.PI) * 0.22 + Math.sin(seconds * 2.6) * 0.02;
      cube.visible = Math.sin(angle) > 0;
      cube.rotation.y = seconds * 1.5;
      body.rotation.y = Math.sin(seconds * 0.7) * 0.6;
    },
  };
}
