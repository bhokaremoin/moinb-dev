import { MathUtils, Mesh, type Material, PlaneGeometry } from "three";

/** One horizontal slice of a panel: its height and where its left and right edges are. */
export type PanelRow = [y: number, left: number, right: number];

const COLUMNS = 24;
const ROWS = 32;
// The outer rim of a panel folds back, which reads as a bevel and hides the gap behind it.
const RIM_SHARE = 0.07;

function sliceAt(rows: PanelRow[], y: number): { left: number; right: number } {
  const nextIndex = Math.max(
    rows.findIndex(([rowY]) => rowY <= y),
    1,
  );
  const [upperY, upperLeft, upperRight] = rows[nextIndex - 1];
  const [lowerY, lowerLeft, lowerRight] = rows[nextIndex];
  const progress = (upperY - y) / (upperY - lowerY);
  return {
    left: MathUtils.lerp(upperLeft, lowerLeft, progress),
    right: MathUtils.lerp(upperRight, lowerRight, progress),
  };
}

/**
 * A curved piece of armour. `rows` give its outline from top to bottom, `depthAt` the curve it
 * follows, and `rimDepth` how far its rim folds back.
 */
export function armourPanel(
  rows: PanelRow[],
  depthAt: (x: number, y: number) => number,
  rimDepth: number,
  material: Material,
): Mesh {
  const geometry = new PlaneGeometry(1, 1, COLUMNS, ROWS);
  const { position, uv } = geometry.attributes;
  const top = rows[0][0];
  const bottom = rows[rows.length - 1][0];
  for (let index = 0; index < position.count; index++) {
    const across = uv.getX(index);
    const up = uv.getY(index);
    const y = MathUtils.lerp(bottom, top, up);
    const { left, right } = sliceAt(rows, y);
    const x = MathUtils.lerp(left, right, across);
    const fromRim = Math.min(across, 1 - across, up, 1 - up);
    const foldBack = 1 - MathUtils.smoothstep(fromRim, 0, RIM_SHARE);
    position.setXYZ(index, x, y, depthAt(x, y) - foldBack * rimDepth);
  }
  geometry.computeVertexNormals();
  const panel = new Mesh(geometry, material);
  panel.castShadow = true;
  panel.receiveShadow = true;
  return panel;
}
