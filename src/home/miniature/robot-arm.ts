import { Group, Mesh, MeshBasicMaterial, OctahedronGeometry } from "three";

import {
  ball,
  cylinder,
  glowing,
  metal,
  roundedBox,
} from "../scene-kit/mesh-builders";
import { mergeMeshes } from "../scene-kit/merge-meshes";

const COLORS = {
  shell: "#d9a24a",
  frame: "#39415a",
  joint: "#aeb8d0",
  light: "#4cc4ff",
};

export type RobotArm = { group: Group; update: (seconds: number) => void };

/** A workshop arm that keeps welding a part on its bench. */
export function createRobotArm(): RobotArm {
  const group = new Group();
  const shell = metal(COLORS.shell);
  const frame = metal(COLORS.frame);
  const joint = metal(COLORS.joint, 0.3);

  const base = new Group();
  base.add(
    cylinder(0.17, 0.08, frame, [0, 0.04, 0]),
    cylinder(0.11, 0.12, shell, [0, 0.13, 0]),
    roundedBox([0.32, 0.24, 0.3], 0.03, frame, [0.02, 0.12, 0.5]),
    roundedBox([0.28, 0.02, 0.26], 0.008, joint, [0.02, 0.25, 0.5]),
  );

  const shoulder = new Group();
  shoulder.position.y = 0.2;
  const upperArm = new Group();
  upperArm.add(
    ball([0.09, 0.09, 0.09], joint, [0, 0, 0]),
    roundedBox([0.1, 0.46, 0.1], 0.035, shell, [0, 0.25, 0]),
  );
  const elbow = new Group();
  elbow.position.y = 0.5;
  const forearm = new Group();
  forearm.add(
    ball([0.075, 0.075, 0.075], joint, [0, 0, 0]),
    roundedBox([0.075, 0.36, 0.075], 0.028, frame, [0, 0.2, 0]),
    cylinder(0.03, 0.1, joint, [0, 0.42, 0]),
    cylinder(0.014, 0.05, glowing(COLORS.light, 1.4), [0, 0.49, 0]),
  );
  elbow.add(mergeMeshes(forearm));
  shoulder.add(mergeMeshes(upperArm), elbow);

  const workpiece = ball([0.08, 0.06, 0.08], shell, [0.02, 0.3, 0.5]);
  const spark = new Mesh(
    new OctahedronGeometry(0.045),
    new MeshBasicMaterial({ color: COLORS.light }),
  );
  spark.position.set(0.02, 0.37, 0.5);
  group.add(mergeMeshes(base), shoulder, workpiece, spark);

  return {
    group,
    update: (seconds) => {
      // Down at the part for most of the time, then up for a look at it.
      const lifted = Math.max(Math.sin(seconds * 0.9), 0) ** 2;
      const isWelding = lifted < 0.05;
      shoulder.rotation.y = 0.04 + Math.sin(seconds * 2.3) * 0.08;
      shoulder.rotation.x = 0.28 - lifted * 0.35;
      elbow.rotation.x = 1.95 - lifted * 0.55;
      workpiece.rotation.y = seconds * 0.6;
      spark.visible = isWelding;
      spark.rotation.set(seconds * 17, seconds * 23, 0);
      spark.scale.setScalar(0.6 + Math.abs(Math.sin(seconds * 31)) * 0.8);
    },
  };
}
