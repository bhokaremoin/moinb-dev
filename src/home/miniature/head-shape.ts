import {
  type Color,
  CubicInterpolant,
  Float32BufferAttribute,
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

/** A line around the head, from the middle of the face (yaw 0) to the back (yaw PI). */
export type Edge = [yaw: number, pitch: number][];

export function smoothEdge(edge: Edge): (yaw: number) => number {
  const curve = new CubicInterpolant(
    Float32Array.from(edge, ([yaw]) => yaw),
    Float32Array.from(edge, ([, pitch]) => pitch),
    1,
  );
  return (yaw) => curve.evaluate(Math.abs(yaw))[0];
}

// Flat across the chin, then a straight run up to the corner of the jaw below the ear.
const jawlinePitchAt = smoothEdge([
  [0, -1.16],
  [0.4, -1.14],
  [0.75, -1.06],
  [1.1, -0.88],
  [1.45, -0.6],
  [1.9, -0.46],
  [Math.PI, -0.45],
]);
const JAW_EDGE_SOFTNESS = 0.07;
const TOP_OF_NECK = new Vector3(0, -0.34, -0.04);

function ovalPoint(yaw: number, pitch: number): Vector3 {
  const x = Math.sin(yaw) * Math.cos(pitch);
  const y = Math.sin(pitch);
  const z = Math.cos(yaw) * Math.cos(pitch);
  const jaw = MathUtils.smoothstep(-y, 0.15, 0.7);
  const crown = MathUtils.smoothstep(y, 0.25, 0.9);
  // The jaw reaches down to a long chin and sits forward; behind it the skull tucks in to the neck.
  const width = HALF_WIDTH * (1 + crown * 0.15 + jaw * 0.01);
  const depth = HALF_DEPTH * (z < 0 ? 1 - jaw * 0.3 : 0.96);
  return new Vector3(
    x * width,
    y * HALF_HEIGHT * (1 - crown * 0.06 + jaw * 0.13),
    z * depth + jaw * 0.07,
  );
}

/** The skin in a direction from the middle of the head. Below the jawline it turns under. */
export function facePoint(yaw: number, pitch: number): Vector3 {
  const jawlinePitch = jawlinePitchAt(yaw);
  const belowJawline = jawlinePitch - pitch;
  const oval = ovalPoint(yaw, pitch);
  if (belowJawline < -JAW_EDGE_SOFTNESS) return oval;

  const underJaw = ovalPoint(yaw, jawlinePitch).lerp(
    TOP_OF_NECK,
    Math.max(belowJawline, 0) / (Math.PI / 2 + jawlinePitch),
  );
  return oval.lerp(
    underJaw,
    MathUtils.smoothstep(belowJawline, -JAW_EDGE_SOFTNESS, JAW_EDGE_SOFTNESS),
  );
}

/** Bends the rows of the mesh so that one of them runs along the jawline, giving it a clean edge. */
function alignToJawline(yaw: number, pitch: number): number {
  const jawlineRow = -1;
  const jawlinePitch = jawlinePitchAt(yaw);
  if (pitch >= 0) return pitch;
  if (pitch >= jawlineRow) return pitch * (jawlinePitch / jawlineRow);
  const towardsNeck = (jawlineRow - pitch) / (Math.PI / 2 + jawlineRow);
  return MathUtils.lerp(jawlinePitch, -Math.PI / 2, towardsNeck);
}

/**
 * A closed surface that follows the head. `thicknessAt` returns how far it stands off the skin,
 * as a share of the head's size; below zero it is hidden under the skin. `colorAt` paints each
 * point, for a material with `vertexColors`.
 */
export function createHeadLayer(
  material: MeshStandardMaterial,
  thicknessAt: (yaw: number, pitch: number, direction: Vector3) => number,
  colorAt?: (yaw: number, pitch: number) => Color,
): Mesh {
  const geometry = new SphereGeometry(1, 216, 144);
  const positions = geometry.attributes.position;
  const direction = new Vector3();
  const colors: number[] = [];
  for (let index = 0; index < positions.count; index++) {
    direction.fromBufferAttribute(positions, index).normalize();
    const yaw = Math.atan2(direction.x, direction.z);
    const pitch = alignToJawline(
      yaw,
      Math.asin(MathUtils.clamp(direction.y, -1, 1)),
    );
    const point = facePoint(yaw, pitch).multiplyScalar(
      1 + thicknessAt(yaw, pitch, direction),
    );
    positions.setXYZ(index, point.x, point.y, point.z);
    if (colorAt) colors.push(...colorAt(yaw, pitch).toArray());
  }
  if (colorAt) {
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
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

export function createFace(
  material: MeshStandardMaterial,
  colorAt: (yaw: number, pitch: number) => Color,
): Mesh {
  return createHeadLayer(material, noseHeight, colorAt);
}
