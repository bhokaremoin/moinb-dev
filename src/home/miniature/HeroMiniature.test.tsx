import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HeroMiniature } from "./HeroMiniature";
import { createMiniatureScene } from "./miniature-scene";

vi.mock("./miniature-scene", () => ({ createMiniatureScene: vi.fn() }));

const scene = {
  play: vi.fn(),
  pause: vi.fn(),
  greet: vi.fn(),
  drawStill: vi.fn(),
  dispose: vi.fn(),
};

let reportVisibility: (isIntersecting: boolean) => void;

function stubBrowser({ reducedMotion }: { reducedMotion: boolean }) {
  vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        reportVisibility = (isIntersecting) => callback([{ isIntersecting }]);
      }
      observe() {}
      disconnect() {}
    },
  );
}

async function scrollTo(isIntersecting: boolean) {
  await act(async () => {
    reportVisibility(isIntersecting);
    await vi.dynamicImportSettled();
  });
}

const waveButton = () =>
  screen.queryByRole("button", { name: "Wave hello again" });

beforeEach(() => {
  vi.mocked(createMiniatureScene).mockReturnValue(scene);
  stubBrowser({ reducedMotion: false });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("HeroMiniature", () => {
  it("loads the scene only once it is on screen", async () => {
    render(<HeroMiniature greeting="Hi!" />);

    await scrollTo(false);
    expect(createMiniatureScene).not.toHaveBeenCalled();

    await scrollTo(true);
    expect(createMiniatureScene).toHaveBeenCalledOnce();
    expect(scene.greet).toHaveBeenCalledOnce();
    expect(scene.play).toHaveBeenCalledOnce();
  });

  it("pauses while scrolled out of view", async () => {
    render(<HeroMiniature greeting="Hi!" />);
    await scrollTo(true);
    expect(scene.pause).not.toHaveBeenCalled();

    await scrollTo(false);

    expect(scene.pause).toHaveBeenCalledOnce();
  });

  it("greets again when clicked", async () => {
    render(<HeroMiniature greeting="Hi!" />);
    await scrollTo(true);

    await userEvent.click(waveButton()!);

    expect(scene.greet).toHaveBeenCalledTimes(2);
  });

  it("shows a still picture to visitors who prefer reduced motion", async () => {
    stubBrowser({ reducedMotion: true });
    render(<HeroMiniature greeting="Hi!" />);

    await scrollTo(true);

    expect(scene.drawStill).toHaveBeenCalledOnce();
    expect(scene.play).not.toHaveBeenCalled();
    expect(waveButton()).not.toBeInTheDocument();
  });

  it("disappears when the browser cannot draw 3D", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.mocked(createMiniatureScene).mockImplementation(() => {
      throw new Error("no WebGL");
    });
    const { container } = render(<HeroMiniature greeting="Hi!" />);

    await scrollTo(true);

    expect(container).toBeEmptyDOMElement();
  });

  it("frees the scene when the visitor leaves the page", async () => {
    const { unmount } = render(<HeroMiniature greeting="Hi!" />);
    await scrollTo(true);

    unmount();

    expect(scene.dispose).toHaveBeenCalledOnce();
  });
});
