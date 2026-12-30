import { BoxGeometry, Group, MathUtils, Mesh, MeshBasicMaterial } from "three";

import {
  cylinder,
  glowing,
  metal,
  roundedBox,
} from "../scene-kit/mesh-builders";
import { typedShare } from "./performance-timeline";

const SCREEN = { width: 1, height: 0.68, middle: 0.56 };
// How far the side screens turn in towards the person in front of the wall.
const WRAP_ANGLE = 0.42;
const FOLDED_ANGLE = 2.6;
const COLORS = {
  shell: "#39415a",
  screen: "#101a3c",
  code: ["#8fa3ff", "#4cc4ff", "#7ee2a8", "#f2b661"],
  bars: "#4cc4ff",
};
const CODE_LINES: { indent: number; length: number }[] = [
  { indent: 0, length: 0.46 },
  { indent: 0.07, length: 0.56 },
  { indent: 0.07, length: 0.36 },
  { indent: 0.14, length: 0.52 },
  { indent: 0.14, length: 0.3 },
  { indent: 0.07, length: 0.42 },
  { indent: 0, length: 0.17 },
];
const CHART_BARS = [0.14, 0.23, 0.18, 0.31, 0.26, 0.4];

export type MonitorWall = {
  group: Group;
  /** `unfolded` goes from 0, side screens folded over the middle one, to 1. */
  update: (secondsTyping: number, unfolded: number) => void;
};

type Picture = { group: Group; update: (secondsTyping: number) => void };

/** Code that types itself. Seen from the front of the screen, +x is on the left. */
function createCode(): Picture {
  const group = new Group();
  const lines = CODE_LINES.map(({ indent, length }, index) => {
    const geometry = new BoxGeometry(length, 0.032, 0.004);
    geometry.translate(-length / 2, 0, 0);
    const color = COLORS.code[index % COLORS.code.length];
    const line = new Mesh(geometry, new MeshBasicMaterial({ color }));
    line.position.set(0.39 - indent, 0.21 - index * 0.07, 0);
    group.add(line);
    return line;
  });
  return {
    group,
    update: (secondsTyping) => {
      lines.forEach((line, index) => {
        const share = typedShare(index, lines.length, secondsTyping);
        line.visible = share > 0;
        line.scale.x = Math.max(share, 0.01);
      });
    },
  };
}

function createChart(): Picture {
  const group = new Group();
  const material = new MeshBasicMaterial({ color: COLORS.bars });
  const bars = CHART_BARS.map((height, index) => {
    const geometry = new BoxGeometry(0.085, height, 0.004);
    geometry.translate(0, height / 2, 0);
    const bar = new Mesh(geometry, material);
    bar.position.set(0.33 - index * 0.132, -0.21, 0);
    group.add(bar);
    return bar;
  });
  return {
    group,
    update: (secondsTyping) => {
      bars.forEach((bar, index) => {
        bar.scale.y = 0.85 + Math.sin(secondsTyping * 1.3 + index * 1.1) * 0.15;
      });
    },
  };
}

function createScreen(picture: Picture): Group {
  const group = new Group();
  const { width, height } = SCREEN;
  picture.group.position.z = -0.034;
  picture.group.scale.setScalar(1.12);
  group.add(
    roundedBox([width, height, 0.045], 0.012, metal(COLORS.shell), [0, 0, 0]),
    roundedBox(
      [width - 0.03, height - 0.04, 0.01],
      0.004,
      glowing(COLORS.screen, 1),
      [0, 0, -0.024],
    ),
    picture.group,
  );
  return group;
}

/** Three joined screens on one stand, facing -z and wrapping round whoever stands there. */
export function createMonitorWall(): MonitorWall {
  const group = new Group();
  const shell = metal(COLORS.shell);
  const { width, height, middle } = SCREEN;
  const pictures = {
    left: createCode(),
    middle: createCode(),
    right: createChart(),
  };

  const middleScreen = createScreen(pictures.middle);
  middleScreen.position.y = middle;
  group.add(
    middleScreen,
    roundedBox([0.12, 0.42, 0.05], 0.02, shell, [0, 0.21, 0.05]),
    roundedBox([0.62, 0.03, 0.24], 0.014, shell, [0, 0.015, 0.03]),
  );

  const wings = [
    { side: 1, picture: pictures.left },
    { side: -1, picture: pictures.right },
  ].map(({ side, picture }) => {
    const hinge = new Group();
    const screen = createScreen(picture);
    hinge.position.set((side * width) / 2, middle, 0);
    screen.position.x = (side * width) / 2;
    hinge.add(screen, cylinder(0.026, height, shell, [0, 0, 0.012]));
    group.add(hinge);
    return { hinge, side };
  });

  return {
    group,
    update: (secondsTyping, unfolded) => {
      for (const picture of Object.values(pictures)) {
        picture.update(secondsTyping);
      }
      for (const { hinge, side } of wings) {
        hinge.rotation.y =
          side * MathUtils.lerp(FOLDED_ANGLE, WRAP_ANGLE, unfolded);
      }
    },
  };
}
