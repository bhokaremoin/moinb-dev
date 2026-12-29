import {
  MathUtils,
  Mesh,
  type MeshStandardMaterial,
  SphereGeometry,
  Vector3,
} from "three";

// Proportions measured from a front photo: the head is about 1.4 times as tall as it is wide.
const HALF_WIDTH = 0.39;
const HALF_HEIGHT = 0.54;
const HALF_DEPTH = 0.45;

/** Where a ray from the middle of the head leaves the skin. `direction` has length 1. */
export function skinPoint(direction: Vector3): Vector3 {
  const { x, y, z } = direction;
  const jaw = MathUtils.smoothstep(-y, 0.15, 0.85);
  // The jaw is squarer than an oval and sits forward; behind it the skull tucks in to the neck.
  const crown = MathUtils.smoothstep(y, 0.25, 0.9);
  const width = HALF_WIDTH * (1 + jaw * 0.03 + crown * 0.22);
  const depth = HALF_DEPTH * (z < 0 ? 1 - jaw * 0.3 : 0.96);
  return new Vector3(
    x * width,
    y * HALF_HEIGHT * (1 - crown * 0.06),
    z * depth + jaw * 0.07,
  );
}

export function facePoint(yaw: number, pitch: number): Vector3 {
  return skinPoint(
    new Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    ),
  );
}

/**
 * A closed surface that follows the head. `thicknessAt` returns how far it stands off the skin,
 * as a share of the head's size; below zero it is hidden under the skin.
 */
export function createHeadLayer(
  material: MeshStandardMaterial,
  thicknessAt: (yaw: number, pitch: number, direction: Vector3) => number,
): Mesh {
  const geometry = new SphereGeometry(1, 216, 144);
  const positions = geometry.attributes.position;
  const direction = new Vector3();
  for (let index = 0; index < positions.count; index++) {
    direction.fromBufferAttribute(positions, index).normalize();
    const yaw = Math.atan2(direction.x, direction.z);
    const pitch = Math.asin(MathUtils.clamp(direction.y, -1, 1));
    const point = skinPoint(direction).multiplyScalar(
      1 + thicknessAt(yaw, pitch, direction),
    );
    positions.setXYZ(index, point.x, point.y, point.z);
  }
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

const NOSE = { topPitch: 0.1, tipPitch: -0.3, basePitch: -0.4 };

function bump(distance: number, radius: number): number {
  return Math.exp(-((distance / radius) ** 2));
}

/** Shaped out of the face rather than added to it, so there are no seams. */
function noseHeight(yaw: number, pitch: number): number {
  const downTheBridge = MathUtils.clamp(
    (NOSE.topPitch - pitch) / (NOSE.topPitch - NOSE.tipPitch),
    0,
    1,
  );
  const underside = MathUtils.smoothstep(pitch, NOSE.basePitch, NOSE.tipPitch);
  const bridge =
    bump(yaw, MathUtils.lerp(0.07, 0.115, downTheBridge)) *
    MathUtils.lerp(0, 0.2, downTheBridge ** 1.4);
  const nostrils =
    bump(Math.abs(yaw) - 0.14, 0.055) *
    bump(pitch - NOSE.tipPitch + 0.02, 0.07) *
    0.075;
  return (bridge + nostrils) * underside;
}

export function createSkull(skin: MeshStandardMaterial): Mesh {
  return createHeadLayer(skin, (yaw, pitch) => noseHeight(yaw, pitch));
}
