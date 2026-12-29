import { MathUtils, type Mesh, type MeshStandardMaterial } from "three";

import { createHeadLayer, type Edge, smoothEdge } from "./head-shape";

// Uncovered parts sink this far under the skin, so the skin itself cuts a smooth edge.
const HIDDEN_DEPTH = -0.03;
const EDGE_STEEPNESS = 0.55;

// Edges are listed from the middle of the face (yaw 0) round to the back of the head (yaw PI).
const HAIRLINE: Edge = [
  [0, 0.7],
  [0.5, 0.66],
  [0.85, 0.46],
  [1.08, 0.16],
  [1.25, -0.04],
  [1.45, 0.12],
  [1.75, 0.08],
  [2, -0.4],
  [Math.PI, -0.5],
];
const BEARD_TOP: Edge = [
  [0, -0.4],
  [0.25, -0.43],
  [0.5, -0.6],
  [0.8, -0.6],
  [1.02, -0.38],
  [1.15, 0.02],
  [1.35, 0.02],
  [1.5, -0.6],
  [Math.PI, -1.2],
];
const MOUTH = { pitch: -0.6, halfWidth: 0.23, halfHeight: 0.06 };

const hairlinePitchAt = smoothEdge(HAIRLINE);
const beardTopPitchAt = smoothEdge(BEARD_TOP);

/** Short around the ears, wavy and full above them, swept towards the character's left. */
export function createHair(material: MeshStandardMaterial): Mesh {
  return createHeadLayer(material, (yaw, pitch, { x, y, z }) => {
    // The fringe falls lower on the side it is swept from.
    const fringeSlant = MathUtils.smoothstep(z, 0.3, 0.8) * x * 0.25;
    const insideHairline = pitch - hairlinePitchAt(yaw) - fringeSlant;
    const topVolume = MathUtils.smoothstep(y, 0.45, 0.9);
    const frontLift = MathUtils.smoothstep(z, -0.3, 0.5);
    const sideVolume = MathUtils.smoothstep(y, 0.1, 0.6);
    const waves =
      Math.sin(x * 13 + z * 9 - y * 7) * 0.024 +
      Math.sin(x * 34 + z * 20 + y * 9) * 0.009;
    const fullThickness =
      0.05 +
      sideVolume * (0.07 + waves) +
      topVolume * (0.03 + frontLift * 0.07 + x * 0.06);
    return MathUtils.clamp(
      insideHairline * EDGE_STEEPNESS,
      HIDDEN_DEPTH,
      fullThickness,
    );
  });
}

/** How much a point on the face is beard (1) rather than bare skin (0): stubble with soft edges. */
export function beardDensity(yaw: number, pitch: number): number {
  const belowTopEdge = beardTopPitchAt(yaw) - pitch;
  const fromMouth = Math.hypot(
    yaw / MOUTH.halfWidth,
    (pitch - MOUTH.pitch) / MOUTH.halfHeight,
  );
  const cheekThinning = MathUtils.smoothstep(Math.abs(yaw), 0.3, 0.8) * 0.12;
  return (
    MathUtils.smoothstep(belowTopEdge, -0.02, 0.08) *
    MathUtils.smoothstep(fromMouth, 0.8, 1.1) *
    (0.9 - cheekThinning)
  );
}
