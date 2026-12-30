import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { isDaytime, watchDaylight } from "./daylight";

let deviceIsDark = false;
let notifyDeviceChange: () => void = () => {};

beforeEach(() => {
  deviceIsDark = false;
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return deviceIsDark;
    },
    addEventListener: (_: string, listener: () => void) => {
      notifyDeviceChange = listener;
    },
    removeEventListener: () => {
      notifyDeviceChange = () => {};
    },
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.theme;
});

describe("isDaytime", () => {
  it("follows the device while the visitor hasn't picked a theme", () => {
    expect(isDaytime()).toBe(true);

    deviceIsDark = true;
    expect(isDaytime()).toBe(false);
  });

  it("follows the visitor's theme over the device", () => {
    document.documentElement.dataset.theme = "dark";
    expect(isDaytime()).toBe(false);

    deviceIsDark = true;
    document.documentElement.dataset.theme = "light";
    expect(isDaytime()).toBe(true);
  });
});

describe("watchDaylight", () => {
  it("reports a theme picked while the page is open, until it is stopped", async () => {
    const onChange = vi.fn();
    const stopWatching = watchDaylight(onChange);

    document.documentElement.dataset.theme = "dark";
    await vi.waitFor(() => expect(onChange).toHaveBeenCalledOnce());

    stopWatching();
    document.documentElement.dataset.theme = "light";
    await Promise.resolve();
    expect(onChange).toHaveBeenCalledOnce();
  });

  it("reports the device switching between light and dark", () => {
    const onChange = vi.fn();
    watchDaylight(onChange);

    notifyDeviceChange();

    expect(onChange).toHaveBeenCalledOnce();
  });
});
