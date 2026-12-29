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

/** Fingers point along the hand's up axis, like the forearm it follows. */
function createHand(skin: MeshStandardMaterial): Group {
  const hand = new Group();
  hand.add(ball([0.085, 0.09, 0.05], skin, [0, 0.02, 0]));
  for (const x of [-0.057, -0.019, 0.019, 0.057]) {
    const finger = limb(0.07, 0.021, skin);
    finger.position.set(x, 0.12, 0);
    finger.rotation.z = -x * 2.5;
    hand.add(finger);
  }
  const thumb = limb(0.055, 0.024, skin);
  thumb.position.set(-0.095, 0.045, 0.01);
  thumb.rotation.z = 0.8;
  hand.add(thumb);
  return hand;
}

export function createArm(
  shoulder: Vector3,
  elbowDirection: Vector3,
  sleeve: MeshStandardMaterial,
  skin: MeshStandardMaterial,
): Arm {
  const group = new Group();
  const upperArm: Mesh = limb(UPPER_ARM_LENGTH, 0.115, sleeve);
  const forearm: Mesh = limb(FOREARM_LENGTH - 0.1, 0.1, sleeve);
  const hand = createHand(skin);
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
    hand.quaternion.copy(forearm.quaternion);
  }

  return { group, forearm, reachFor };
}
