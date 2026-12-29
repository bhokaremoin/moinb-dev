import {
  CubicInterpolant,
  MathUtils,
  type Mesh,
  type MeshStandardMaterial,
} from "three";

import { createHeadLayer } from "./head-shape";

// Uncovered parts sink this far under the skin, so the skin itself cuts a smooth edge.
const HIDDEN_DEPTH = -0.03;
const EDGE_STEEPNESS = 0.55;

type Edge = [yaw: number, pitch: number][];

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
  [0, -0.43],
  [0.25, -0.47],
  [0.5, -0.61],
  [0.8, -0.6],
  [1.02, -0.36],
  [1.15, 0.02],
  [1.35, 0.02],
  [1.5, -0.6],
  [Math.PI, -1.2],
];
const MOUTH = { pitch: -0.6, halfWidth: 0.25, halfHeight: 0.08 };

function smoothEdge(edge: Edge): (yaw: number) => number {
  const curve = new CubicInterpolant(
    Float32Array.from(edge, ([yaw]) => yaw),
    Float32Array.from(edge, ([, pitch]) => pitch),
    1,
  );
  return (yaw) => curve.evaluate(Math.abs(yaw))[0];
}

const hairlinePitchAt = smoothEdge(HAIRLINE);
const beardTopPitchAt = smoothEdge(BEARD_TOP);

/** Short at the sides, longer on top and swept up towards the character's left. */
export function createHair(material: MeshStandardMaterial): Mesh {
  return createHeadLayer(material, (yaw, pitch, { x, y, z }) => {
    // The fringe falls lower on the side it is swept from.
    const fringeSlant = MathUtils.smoothstep(z, 0.3, 0.8) * x * 0.25;
    const insideHairline = pitch - hairlinePitchAt(yaw) - fringeSlant;
    const topVolume = MathUtils.smoothstep(y, 0.45, 0.9);
    const frontLift = MathUtils.smoothstep(z, -0.3, 0.5);
    const strands =
      (Math.sin(x * 20 + z * 14 - y * 6) * 0.016 +
        Math.sin(x * 43 + z * 25 + y * 9) * 0.008) *
      topVolume;
    const fullThickness =
      0.055 + topVolume * (0.04 + frontLift * 0.07 + x * 0.06) + strands;
    return MathUtils.clamp(
      insideHairline * EDGE_STEEPNESS,
      HIDDEN_DEPTH,
      fullThickness,
    );
  });
}

export function createBeard(material: MeshStandardMaterial): Mesh {
  return createHeadLayer(material, (yaw, pitch) => {
    const belowTopEdge = beardTopPitchAt(yaw) - pitch;
    const outsideMouth =
      (Math.hypot(
        yaw / MOUTH.halfWidth,
        (pitch - MOUTH.pitch) / MOUTH.halfHeight,
      ) -
        1) *
      MOUTH.halfHeight;
    return MathUtils.clamp(
      Math.min(belowTopEdge, outsideMouth) * EDGE_STEEPNESS,
      HIDDEN_DEPTH,
      0.026,
    );
  });
}
