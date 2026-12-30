import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  TorusGeometry,
} from "three";

import { mergeMeshes } from "../../scene-kit/merge-meshes";

export type Station = {
  group: Group;
  /** Height above the floor, where the floor is 2 wide. */
  height: number;
  /** `secondsInView` starts again each time the station comes into the window. */
  update: (seconds: number, secondsInView: number) => void;
  /** Whether part of the station is outside its spot, so it must not stop there. */
  reachesOutside?: (secondsInView: number) => boolean;
};

export const STATION_COLORS = {
  floor: "#2f3760",
  step: "#4a5690",
  line: "#5b7cff",
  light: "#4cc4ff",
  dark: "#39415a",
  joint: "#1d212c",
  body: "#aeb8d0",
  accent: "#3f5be0",
  warm: "#ffb27a",
  go: "#54e0a0",
};
const SIDES = 8;
const FLAT_SIDE_FORWARD = Math.PI / SIDES;

function octagon(radius: number, height: number, top: number, color: string) {
  const slab = new Mesh(
    new CylinderGeometry(radius, radius, height, SIDES),
    new MeshStandardMaterial({ color, roughness: 0.6, flatShading: true }),
  );
  slab.position.y = top - height / 2;
  slab.rotation.y = FLAT_SIDE_FORWARD;
  return slab;
}

/** The same eight-sided floor as Jarvis's lab, so every station belongs to it. */
export function createPlatform(): Group {
  const ring = new Mesh(
    new TorusGeometry(0.86, 0.011, 6, SIDES),
    new MeshBasicMaterial({ color: STATION_COLORS.line }),
  );
  ring.rotation.set(Math.PI / 2, 0, FLAT_SIDE_FORWARD);
  ring.position.y = 0.01;
  const platform = new Group();
  platform.add(
    octagon(1, 0.08, 0, STATION_COLORS.floor),
    octagon(1.07, 0.07, -0.08, STATION_COLORS.step),
    octagon(0.5, 0.14, -0.15, STATION_COLORS.floor),
    ring,
  );
  return mergeMeshes(platform);
}

export function hologramFill(
  opacity: number,
  color = STATION_COLORS.line,
): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    side: DoubleSide,
    depthWrite: false,
  });
}

export function hologramLines(
  opacity: number,
  color = STATION_COLORS.line,
): LineBasicMaterial {
  return new LineBasicMaterial({ color, transparent: true, opacity });
}

/** A see-through box with bright edges. */
export function hologramBox(
  size: [x: number, y: number, z: number],
  opacity: number,
): Group {
  const box = new BoxGeometry(...size);
  const group = new Group();
  group.add(
    new Mesh(box, hologramFill(opacity)),
    new LineSegments(new EdgesGeometry(box), hologramLines(0.85)),
  );
  return group;
}

/** A flat, glowing rectangle, such as a line of text on a holographic screen. */
export function hologramBar(
  [width, height]: [number, number],
  [x, y, z]: [number, number, number],
  opacity = 0.6,
  color = STATION_COLORS.line,
): Mesh {
  const bar = new Mesh(
    new PlaneGeometry(width, height),
    hologramFill(opacity, color),
  );
  bar.position.set(x, y, z);
  return bar;
}
