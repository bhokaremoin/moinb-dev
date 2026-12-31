import { type Group, MathUtils, Mesh, Shape, ShapeGeometry } from "three";

import { showAtSize } from "../../scene-kit/mesh-builders";
import {
  createPlatform,
  hologramBar,
  hologramBox,
  hologramFill,
  type Station,
  STATION_COLORS,
} from "./station";

const SCREEN = { width: 1.15, height: 0.68, x: -0.16, y: 0.74, z: -0.3 };
const SOUND_BARS = 15;
const SECONDS_PER_ANSWER = 7;

function createPlaySign(): Mesh {
  const triangle = new Shape();
  triangle.moveTo(-0.09, -0.12);
  triangle.lineTo(0.13, 0);
  triangle.lineTo(-0.09, 0.12);
  triangle.closePath();
  const sign = new Mesh(
    new ShapeGeometry(triangle),
    hologramFill(0.95, STATION_COLORS.light),
  );
  sign.position.set(0, 0.06, 0.015);
  return sign;
}

function createSpeechBubble(
  color: string,
  [width, height]: [number, number],
  lineWidths: number[],
): Group {
  const bubble = hologramBox([width, height, 0.03], 0.32);
  lineWidths.forEach((lineWidth, index) => {
    const x = (lineWidth - width) / 2 + 0.06;
    const y = height / 2 - 0.08 - index * 0.08;
    bubble.add(hologramBar([lineWidth, 0.035], [x, y, 0.02], 0.9, color));
  });
  return bubble;
}

/** A video whose sound is turned into text: a question appears, then its answer. */
export function createVideoQuestions(): Station {
  const group = createPlatform();
  const screen = hologramBox([SCREEN.width, SCREEN.height, 0.03], 0.24);
  const played = hologramBar(
    [1, 0.03],
    [0, -0.26, 0.02],
    1,
    STATION_COLORS.warm,
  );
  screen.add(createPlaySign(), played);
  screen.position.set(SCREEN.x, SCREEN.y, SCREEN.z);

  const sound = Array.from({ length: SOUND_BARS }, (_, index) => {
    const x = SCREEN.x + (index / (SOUND_BARS - 1) - 0.5) * 1.1;
    return hologramBar([0.035, 0.2], [x, 0.16, 0.1], 0.9, STATION_COLORS.light);
  });
  const question = createSpeechBubble(STATION_COLORS.warm, [0.5, 0.17], [0.34]);
  question.position.set(0.4, 0.98, 0.18);
  const answer = createSpeechBubble(
    STATION_COLORS.light,
    [0.62, 0.32],
    [0.48, 0.42, 0.26],
  );
  answer.position.set(0.48, 0.62, 0.34);
  group.add(screen, ...sound, question, answer);

  return {
    group,
    height: 1.2,
    update: (seconds) => {
      const progress = (seconds % SECONDS_PER_ANSWER) / SECONDS_PER_ANSWER;
      const stays = 1 - MathUtils.smoothstep(progress, 0.93, 1);
      played.scale.x = Math.max(progress, 0.01);
      played.position.x = (progress - 1) / 2;
      showAtSize(question, MathUtils.smoothstep(progress, 0.12, 0.18) * stays);
      showAtSize(answer, MathUtils.smoothstep(progress, 0.38, 0.45) * stays);
      sound.forEach((bar, index) => {
        const loudness = Math.sin(seconds * 5 + index * 1.7);
        bar.scale.y = 0.25 + 0.75 * Math.abs(loudness * Math.sin(index * 2.3));
      });
    },
  };
}
