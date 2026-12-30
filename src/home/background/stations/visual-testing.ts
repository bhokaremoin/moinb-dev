import { Group } from "three";

import {
  createPlatform,
  hologramBar,
  hologramBox,
  type Station,
  STATION_COLORS,
} from "./station";

const WINDOW = { width: 1.05, height: 0.7 };
const MIDDLE = 0.64;
const FRONT = 0.015;

function createBrowserWindow(fill: number): Group {
  const { light, line } = STATION_COLORS;
  const browser = hologramBox([WINDOW.width, WINDOW.height, 0.02], fill);
  browser.add(
    hologramBar([WINDOW.width, 0.09], [0, 0.305, FRONT]),
    hologramBar([0.36, 0.2], [-0.28, 0.1, FRONT], 0.55, light),
    hologramBar([0.42, 0.05], [0.22, 0.12, FRONT], 0.55, line),
    hologramBar([0.42, 0.05], [0.22, 0.02, FRONT], 0.55, line),
    hologramBar([0.88, 0.12], [0, -0.18, FRONT], 0.55, line),
  );
  return browser;
}

/** Copies of the same web page, with a scan line that compares them. */
export function createVisualTesting(): Station {
  const group = createPlatform();
  const windows = [0.16, 0.22, 0.28].map((fill, index) => {
    const browser = createBrowserWindow(fill);
    browser.position.set(index * 0.1 - 0.1, MIDDLE, (index - 1) * 0.34);
    return browser;
  });
  const scanLine = hologramBar(
    [1.2, 0.018],
    [0.1, MIDDLE, 0.38],
    1,
    STATION_COLORS.warm,
  );
  group.add(...windows, scanLine);

  return {
    group,
    height: 1.1,
    update: (seconds) => {
      windows.forEach((browser, index) => {
        browser.position.y = MIDDLE + Math.sin(seconds * 0.9 + index) * 0.025;
      });
      scanLine.position.y = MIDDLE + Math.sin(seconds * 0.8) * 0.3;
    },
  };
}
