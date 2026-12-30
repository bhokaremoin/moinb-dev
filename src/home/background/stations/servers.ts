import { Group, type Mesh } from "three";

import { mergeMeshes } from "../../scene-kit/merge-meshes";
import { glowing, metal, roundedBox } from "../../scene-kit/mesh-builders";
import { createPlatform, type Station, STATION_COLORS } from "./station";

const RACKS = [
  { x: -0.48, z: -0.1, height: 0.95 },
  { x: 0, z: -0.22, height: 1.25 },
  { x: 0.48, z: -0.1, height: 0.8 },
];
const RACK_DEPTH = 0.42;

/** Server racks whose lights grow and shrink with the work they do. */
export function createServers(): Station {
  const group = createPlatform();
  const racks = new Group();
  const cabinet = metal(STATION_COLORS.dark);
  const lights: Mesh[] = [];
  const colors = [STATION_COLORS.light, STATION_COLORS.line].map((color) =>
    glowing(color, 1),
  );
  for (const { x, z, height } of RACKS) {
    racks.add(
      roundedBox([0.38, height, RACK_DEPTH], 0.03, cabinet, [x, height / 2, z]),
    );
    for (let y = 0.14; y < height - 0.06; y += 0.15) {
      lights.push(
        roundedBox([0.26, 0.03, 0.01], 0.004, colors[lights.length % 2], [
          x,
          y,
          z + RACK_DEPTH / 2 + 0.005,
        ]),
      );
    }
  }
  group.add(mergeMeshes(racks), ...lights);

  return {
    group,
    height: 1.25,
    update: (seconds) => {
      lights.forEach((light, index) => {
        light.scale.x = 0.35 + 0.65 * Math.abs(Math.sin(seconds + index * 1.9));
      });
    },
  };
}
