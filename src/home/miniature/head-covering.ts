import {
  MathUtils,
  Mesh,
  type MeshStandardMaterial,
  SphereGeometry,
  Vector3,
} from "three";

export const HEAD_RADII = new Vector3(0.5, 0.52, 0.49);

// Uncovered parts sink this far under the skin, so the skin itself cuts a smooth edge.
const HIDDEN_DEPTH = -0.03;
const EDGE_STEEPNESS = 0.55;

type Edge = [yaw: number, pitch: number][];

// Edges are listed from the middle of the face (yaw 0) round to the back of the head (yaw PI).
const HAIRLINE: Edge = [
  [0, 0.74],
  [0.5, 0.68],
  [0.85, 0.48],
  [1.1, 0.14],
  [1.3, 0.05],
  [1.5, 0.24],
  [1.75, 0.18],
  [2, -0.35],
  [Math.PI, -0.45],
];
const BEARD_TOP: Edge = [
  [0, -0.21],
  [0.2, -0.24],
  [0.4, -0.42],
  [0.65, -0.48],
  [0.95, -0.28],
  [1.14, 0.14],
  [1.3, 0.14],
  [1.45, -0.5],
  [Math.PI, -1.2],
];
const MOUTH = { pitch: -0.37, halfWidth: 0.24, halfHeight: 0.1 };

function edgePitchAt(edge: Edge, yaw: number): number {
  const distance = Math.abs(yaw);
  const nextIndex = edge.findIndex(([edgeYaw]) => edgeYaw >= distance);
  if (nextIndex <= 0) return edge[0][1];
  const [startYaw, startPitch] = edge[nextIndex - 1];
  const [endYaw, endPitch] = edge[nextIndex];
  const progress = MathUtils.smoothstep(distance, startYaw, endYaw);
  return MathUtils.lerp(startPitch, endPitch, progress);
}

/** A layer over the head. `thicknessAt` returns a share of the head's size; negative is hidden. */
function createCovering(
  material: MeshStandardMaterial,
  thicknessAt: (yaw: number, pitch: number, direction: Vector3) => number,
): Mesh {
  const geometry = new SphereGeometry(1, 144, 108);
  const positions = geometry.attributes.position;
  const direction = new Vector3();
  for (let index = 0; index < positions.count; index++) {
    direction.fromBufferAttribute(positions, index).normalize();
    const yaw = Math.atan2(direction.x, direction.z);
    const pitch = Math.asin(MathUtils.clamp(direction.y, -1, 1));
    const thickness = Math.max(
      thicknessAt(yaw, pitch, direction),
      HIDDEN_DEPTH,
    );
    direction.multiply(HEAD_RADII).multiplyScalar(1 + thickness);
    positions.setXYZ(index, direction.x, direction.y, direction.z);
  }
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = true;
  return mesh;
}

/** Short at the sides, longer on top and swept up towards the character's left. */
export function createHair(material: MeshStandardMaterial): Mesh {
  return createCovering(material, (yaw, pitch, { x, y, z }) => {
    // The fringe falls lower on the side it is swept from.
    const fringeSlant = MathUtils.smoothstep(z, 0.3, 0.8) * x * 0.3;
    const insideHairline = pitch - edgePitchAt(HAIRLINE, yaw) - fringeSlant;
    const topVolume = MathUtils.smoothstep(y, 0.45, 0.85);
    const frontLift = MathUtils.smoothstep(z, -0.3, 0.55);
    const strands = Math.sin(x * 20 + z * 14 - y * 6) * 0.012 * topVolume;
    const fullThickness =
      0.05 + topVolume * (0.03 + frontLift * 0.09 + x * 0.1) + strands;
    return Math.min(insideHairline * EDGE_STEEPNESS, fullThickness);
  });
}

export function createBeard(material: MeshStandardMaterial): Mesh {
  return createCovering(material, (yaw, pitch) => {
    const belowTopEdge = edgePitchAt(BEARD_TOP, yaw) - pitch;
    const outsideMouth =
      (Math.hypot(
        yaw / MOUTH.halfWidth,
        (pitch - MOUTH.pitch) / MOUTH.halfHeight,
      ) -
        1) *
      MOUTH.halfHeight;
    return Math.min(
      belowTopEdge * EDGE_STEEPNESS,
      outsideMouth * EDGE_STEEPNESS,
      0.035,
    );
  });
}
