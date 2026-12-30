import { Group, MathUtils } from "three";

import { mergeMeshes } from "../../scene-kit/merge-meshes";
import { glowing, metal, roundedBox } from "../../scene-kit/mesh-builders";
import {
  createPlatform,
  hologramBar,
  hologramBox,
  type Station,
  STATION_COLORS,
} from "./station";

const KEYS = [-0.42, 0, 0.42];
const SECONDS_PER_KEY = 2.4;
const KEY_HEIGHT = 0.15;

function createKey(x: number): Group {
  const key = new Group();
  key.add(
    roundedBox(
      [0.34, 0.12, 0.34],
      0.045,
      metal(STATION_COLORS.body, 0.4),
      [0, 0, 0],
    ),
    roundedBox(
      [0.13, 0.012, 0.13],
      0.005,
      glowing(STATION_COLORS.line, 1),
      [0, 0.062, 0],
    ),
  );
  key.position.set(x, KEY_HEIGHT, 0.42);
  return mergeMeshes(key);
}

function createCopiedCard(): Group {
  const card = hologramBox([0.62, 0.42, 0.015], 0.22);
  card.add(
    hologramBar([0.16, 0.16], [-0.18, 0.06, 0.012], 0.75, STATION_COLORS.light),
    hologramBar([0.26, 0.04], [0.12, 0.11, 0.012]),
    hologramBar([0.26, 0.04], [0.12, 0.02, 0.012]),
    hologramBar([0.5, 0.04], [0, -0.11, 0.012]),
  );
  return card;
}

/** Keys pressed in turn, each bringing its copied card out of the pile. */
export function createClipboard(): Station {
  const group = createPlatform();
  const keyboard = roundedBox(
    [1.36, 0.08, 0.48],
    0.035,
    metal(STATION_COLORS.dark),
    [0, 0.05, 0.42],
  );
  const keys = KEYS.map(createKey);
  const cards = KEYS.map(createCopiedCard);
  group.add(keyboard, ...keys, ...cards);

  return {
    group,
    height: 1.25,
    update: (seconds) => {
      const cycle = (seconds / SECONDS_PER_KEY) % KEYS.length;
      keys.forEach((key, index) => {
        const sincePressed = (cycle - index + KEYS.length) % KEYS.length;
        const isDown = 1 - MathUtils.smoothstep(sincePressed, 0, 0.18);
        const raised =
          MathUtils.smoothstep(sincePressed, 0.04, 0.3) *
          (1 - MathUtils.smoothstep(sincePressed, 0.95, 1.3));
        key.position.y = KEY_HEIGHT - isDown * 0.045;
        cards[index].position.set(
          MathUtils.lerp((index - 1) * 0.06, 0, raised),
          0.42 + raised * 0.5,
          -0.42 + index * 0.1 + raised * 0.22,
        );
        cards[index].scale.setScalar(0.85 + raised * 0.35);
      });
    },
  };
}
