import { Group, type MeshStandardMaterial, Vector3 } from "three";

import { mergeMeshes } from "../scene-kit/merge-meshes";
import {
  ball,
  cylinder,
  limb,
  roundedBox,
  stretchBetween,
} from "../scene-kit/mesh-builders";

const UPPER_ARM_LENGTH = 0.38;
const FOREARM_LENGTH = 0.36;
const LONGEST_REACH = (UPPER_ARM_LENGTH + FOREARM_LENGTH) * 0.995;

export type Arm = {
  group: Group;
  /** Moves the hand to a point and bends the elbow to match. */
  reachFor: (target: Vector3) => void;
};

type ArmMaterials = Record<
  "armour" | "joints" | "hand" | "accent" | "trim" | "palmLight",
  MeshStandardMaterial
>;

/** Fingers point along the hand's up axis, like the forearm it follows. */
function createHand(
  material: MeshStandardMaterial,
  palmLight: MeshStandardMaterial,
): Group {
  const hand = new Group();
  const light = cylinder(0.034, 0.012, palmLight, [0, 0.03, 0.052]);
  light.rotation.x = Math.PI / 2;
  hand.add(roundedBox([0.17, 0.16, 0.1], 0.04, material, [0, 0.03, 0]), light);
  for (const x of [-0.06, 0, 0.06]) {
    const finger = limb(0.07, 0.026, material);
    finger.position.set(x, 0.14, 0);
    finger.rotation.z = -x * 2.5;
    hand.add(finger);
  }
  const thumb = limb(0.055, 0.026, material);
  thumb.position.set(-0.105, 0.05, 0.01);
  thumb.rotation.z = 0.8;
  hand.add(thumb);
  return mergeMeshes(hand);
}

export function createArm(
  shoulder: Vector3,
  elbowDirection: Vector3,
  materials: ArmMaterials,
): Arm {
  const group = new Group();
  const upperArm = limb(UPPER_ARM_LENGTH - 0.1, 0.085, materials.joints);
  const forearm = limb(FOREARM_LENGTH - 0.12, 0.105, materials.armour);
  const elbowJoint = ball([0.1, 0.1, 0.1], materials.hand, [0, 0, 0]);
  const hand = createHand(materials.hand, materials.palmLight);
  upperArm.add(
    cylinder(0.105, 0.13, materials.armour, [0, 0.01, 0]),
    cylinder(0.109, 0.018, materials.trim, [0, -0.055, 0]),
  );
  forearm.add(
    cylinder(0.128, 0.035, materials.hand, [0, 0.13, 0]),
    cylinder(0.118, 0.02, materials.trim, [0, -0.13, 0]),
  );
  // One gauntlet plate on each face, since the forearm rolls as it moves.
  for (const face of [-1, 1]) {
    forearm.add(
      roundedBox([0.13, 0.2, 0.04], 0.016, materials.accent, [
        0,
        0.01,
        face * 0.1,
      ]),
      roundedBox([0.024, 0.13, 0.014], 0.006, materials.palmLight, [
        0,
        0.01,
        face * 0.124,
      ]),
    );
  }
  elbowJoint.add(cylinder(0.55, 2.1, materials.joints, [0, 0, 0]));
  group.add(upperArm, forearm, elbowJoint, hand);

  function reachFor(target: Vector3) {
    const toTarget = target.clone().sub(shoulder);
    const reach = Math.min(toTarget.length(), LONGEST_REACH);
    const direction = toTarget.normalize();
    // The elbow lies where circles around the shoulder and the hand meet, on the bend side.
    const alongArm =
      (UPPER_ARM_LENGTH ** 2 - FOREARM_LENGTH ** 2 + reach ** 2) / (2 * reach);
    const bend = Math.sqrt(Math.max(UPPER_ARM_LENGTH ** 2 - alongArm ** 2, 0));
    const bendDirection = elbowDirection
      .clone()
      .addScaledVector(direction, -elbowDirection.dot(direction))
      .normalize();
    const elbow = shoulder
      .clone()
      .addScaledVector(direction, alongArm)
      .addScaledVector(bendDirection, bend);
    const wrist = shoulder.clone().addScaledVector(direction, reach);

    stretchBetween(upperArm, shoulder, elbow);
    stretchBetween(forearm, elbow, wrist.clone().lerp(elbow, 0.2));
    elbowJoint.position.copy(elbow);
    hand.position.copy(wrist);
    hand.quaternion.copy(forearm.quaternion);
  }

  return { group, reachFor };
}
