import { Group, type Mesh, type MeshStandardMaterial, Vector3 } from "three";

import { ball, limb, stretchBetween } from "./mesh-builders";

const UPPER_ARM_LENGTH = 0.38;
const FOREARM_LENGTH = 0.36;
const LONGEST_REACH = (UPPER_ARM_LENGTH + FOREARM_LENGTH) * 0.995;

export type Arm = {
  group: Group;
  /** Its local up axis runs from the elbow to the wrist. */
  forearm: Mesh;
  /** Moves the hand to a point and bends the elbow to match. */
  reachFor: (target: Vector3) => void;
};

export function createArm(
  shoulder: Vector3,
  elbowDirection: Vector3,
  sleeve: MeshStandardMaterial,
  skin: MeshStandardMaterial,
): Arm {
  const group = new Group();
  const upperArm: Mesh = limb(UPPER_ARM_LENGTH, 0.115, sleeve);
  const forearm: Mesh = limb(FOREARM_LENGTH - 0.1, 0.1, sleeve);
  const hand: Mesh = ball([0.105, 0.115, 0.09], skin, [0, 0, 0]);
  group.add(upperArm, forearm, hand);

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
    hand.position.copy(wrist);
  }

  return { group, forearm, reachFor };
}
