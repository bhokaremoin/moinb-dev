import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from "three";

import { cylinder, glowing, metal, roundedBox } from "./mesh-builders";
import { typedShare } from "./performance-timeline";

const SCREEN = { width: 0.66, height: 0.4, middle: 0.4 };
const COLORS = {
  shell: "#39415a",
  screen: "#101a3c",
  code: ["#8fa3ff", "#4cc4ff", "#7ee2a8", "#f2b661"],
  bars: "#4cc4ff",
};
const CODE_LINES: { indent: number; length: number }[] = [
  { indent: 0, length: 0.34 },
  { indent: 0.05, length: 0.4 },
  { indent: 0.05, length: 0.26 },
  { indent: 0.1, length: 0.38 },
  { indent: 0.1, length: 0.22 },
  { indent: 0.05, length: 0.3 },
  { indent: 0, length: 0.12 },
];
const CHART_BARS = [0.09, 0.15, 0.12, 0.2, 0.17, 0.26];

export type Monitor = {
  group: Group;
  update: (secondsTyping: number) => void;
};

/** Code that types itself. Seen from the front of the screen, +x is on the left. */
function createCode() {
  const group = new Group();
  const lines = CODE_LINES.map(({ indent, length }, index) => {
    const geometry = new BoxGeometry(length, 0.022, 0.004);
    geometry.translate(-length / 2, 0, 0);
    const color = COLORS.code[index % COLORS.code.length];
    const line = new Mesh(geometry, new MeshBasicMaterial({ color }));
    line.position.set(0.27 - indent, 0.14 - index * 0.046, 0);
    group.add(line);
    return line;
  });
  return {
    group,
    update: (secondsTyping: number) => {
      lines.forEach((line, index) => {
        const share = typedShare(index, lines.length, secondsTyping);
        line.visible = share > 0;
        line.scale.x = Math.max(share, 0.01);
      });
    },
  };
}

function createChart() {
  const group = new Group();
  const material = new MeshBasicMaterial({ color: COLORS.bars });
  const bars = CHART_BARS.map((height, index) => {
    const geometry = new BoxGeometry(0.055, height, 0.004);
    geometry.translate(0, height / 2, 0);
    const bar = new Mesh(geometry, material);
    bar.position.set(0.23 - index * 0.092, -0.14, 0);
    group.add(bar);
    return bar;
  });
  return {
    group,
    update: (secondsTyping: number) => {
      bars.forEach((bar, index) => {
        bar.scale.y = 0.85 + Math.sin(secondsTyping * 1.3 + index * 1.1) * 0.15;
      });
    },
  };
}

/** Stands on the desk with its screen towards -z, where Jarvis is. */
export function createMonitor(content: "code" | "chart"): Monitor {
  const group = new Group();
  const shell = metal(COLORS.shell);
  const picture = content === "code" ? createCode() : createChart();
  const { width, height, middle } = SCREEN;

  picture.group.position.set(0, middle, -0.032);
  group.add(
    roundedBox([width + 0.04, height + 0.04, 0.04], 0.016, shell, [
      0,
      middle,
      0,
    ]),
    roundedBox([width, height, 0.01], 0.004, glowing(COLORS.screen, 1), [
      0,
      middle,
      -0.022,
    ]),
    roundedBox([0.06, 0.24, 0.04], 0.015, shell, [0, 0.12, 0.03]),
    cylinder(0.12, 0.02, shell, [0, 0.01, 0.03]),
    picture.group,
  );
  return { group, update: picture.update };
}
