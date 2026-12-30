import { MathUtils } from "three";

import { showAtSize } from "../../scene-kit/mesh-builders";
import {
  createPlatform,
  hologramBar,
  hologramBox,
  type Station,
  STATION_COLORS,
} from "./station";

const SECONDS_PER_BUILD = 8;
const { light, line, warm } = STATION_COLORS;
const PAGE_PARTS: {
  size: [number, number];
  x: number;
  y: number;
  color: string;
}[] = [
  { size: [1.1, 0.08], x: 0, y: 0.34, color: line },
  { size: [0.46, 0.08], x: -0.3, y: 0.18, color: light },
  { size: [0.46, 0.04], x: -0.3, y: 0.08, color: line },
  { size: [0.2, 0.07], x: -0.43, y: -0.02, color: warm },
  { size: [0.44, 0.3], x: 0.3, y: 0.08, color: line },
  { size: [0.32, 0.18], x: -0.38, y: -0.26, color: line },
  { size: [0.32, 0.18], x: 0, y: -0.26, color: light },
  { size: [0.32, 0.18], x: 0.38, y: -0.26, color: line },
];

/** A web page that builds itself, part by part. For projects without a station of their own. */
export function createWebsite(): Station {
  const group = createPlatform();
  const page = hologramBox([1.25, 0.86, 0.02], 0.16);
  const parts = PAGE_PARTS.map(({ size, x, y, color }) => {
    const part = hologramBox([...size, 0.05], 0.25);
    part.add(hologramBar(size, [0, 0, 0.03], 0.7, color));
    part.position.set(x, y, 0);
    page.add(part);
    return part;
  });
  page.position.y = 0.72;
  group.add(page);

  return {
    group,
    height: 1.2,
    update: (seconds) => {
      const progress = (seconds % SECONDS_PER_BUILD) / SECONDS_PER_BUILD;
      const stays = 1 - MathUtils.smoothstep(progress, 0.92, 1);
      parts.forEach((part, index) => {
        const startsAt = 0.04 + index * 0.06;
        const arrived = MathUtils.smoothstep(
          progress,
          startsAt,
          startsAt + 0.09,
        );
        showAtSize(part, arrived * stays);
        part.position.z = 0.03 + (1 - arrived) * 0.5;
      });
    },
  };
}
