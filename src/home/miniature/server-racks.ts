import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
} from "three";

import { glowing, metal, roundedBox } from "../scene-kit/mesh-builders";
import { mergeMeshes } from "../scene-kit/merge-meshes";

const RACK = { width: 0.5, height: 2.15, depth: 0.4 };
const SERVERS_PER_RACK = 9;
const LIGHTS_PER_SERVER = 5;
const COLORS = { frame: "#2a3046", server: "#465070", strip: "#4cc4ff" };
const LIGHT_COLORS = ["#4cc4ff", "#7ee2a8", "#8fa3ff", "#f2b661"].map(
  (color) => new Color(color),
);
const LIGHT_OFF = new Color("#1c2338");
const BLINKS_PER_SECOND = 5;

export type ServerRack = { group: Group; update: (seconds: number) => void };

/** The same light is on or off for a whole blink, without following a visible pattern. */
function isLit(light: number, blink: number): boolean {
  const noise = Math.sin(light * 12.9898 + blink * 78.233) * 43758.5453;
  return noise - Math.floor(noise) > 0.35;
}

export function createServerRack(rackIndex: number): ServerRack {
  const group = new Group();
  const cabinet = new Group();
  const frame = metal(COLORS.frame);
  const server = metal(COLORS.server, 0.5);
  const strip = glowing(COLORS.strip, 0.9);
  const { width, height, depth } = RACK;
  const front = depth / 2;

  cabinet.add(
    roundedBox([width, height, depth], 0.025, frame, [0, height / 2, 0]),
  );
  for (const side of [-1, 1]) {
    cabinet.add(
      roundedBox([0.014, height - 0.2, 0.014], 0.005, strip, [
        side * (width / 2 - 0.025),
        height / 2,
        front,
      ]),
    );
  }

  const lights = new InstancedMesh(
    new BoxGeometry(0.026, 0.02, 0.01),
    new MeshBasicMaterial(),
    SERVERS_PER_RACK * LIGHTS_PER_SERVER,
  );
  for (let shelf = 0; shelf < SERVERS_PER_RACK; shelf++) {
    const y = 0.2 + shelf * 0.22;
    cabinet.add(
      roundedBox([width - 0.1, 0.17, 0.05], 0.012, server, [0, y, front]),
      roundedBox([0.13, 0.03, 0.02], 0.006, frame, [-0.1, y, front + 0.022]),
    );
    for (let light = 0; light < LIGHTS_PER_SERVER; light++) {
      lights.setMatrixAt(
        shelf * LIGHTS_PER_SERVER + light,
        new Matrix4().setPosition(light * 0.036, y, front + 0.028),
      );
    }
  }
  group.add(mergeMeshes(cabinet), lights);

  let shownBlink: number | undefined;
  return {
    group,
    update: (seconds) => {
      const blink = Math.floor(seconds * BLINKS_PER_SECOND);
      if (blink === shownBlink) return;
      shownBlink = blink;
      for (let light = 0; light < lights.count; light++) {
        const color = LIGHT_COLORS[(light * 7 + rackIndex) % 4];
        const isOn = isLit(light + rackIndex * 100, blink);
        lights.setColorAt(light, isOn ? color : LIGHT_OFF);
      }
      if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
    },
  };
}
