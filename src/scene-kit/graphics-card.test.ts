import { afterEach, describe, expect, it, vi } from "vitest";

import { drawsWithoutGraphicsCard } from "./graphics-card";

const RENDERER_NAME = 0x9246;

function browserDrawsWith(rendererName: string) {
  const context = {
    getExtension: (name: string) =>
      name === "WEBGL_debug_renderer_info"
        ? { UNMASKED_RENDERER_WEBGL: RENDERER_NAME }
        : null,
    getParameter: (parameter: number) =>
      parameter === RENDERER_NAME ? rendererName : null,
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    context as unknown as RenderingContext,
  );
}

describe("drawsWithoutGraphicsCard", () => {
  afterEach(() => vi.restoreAllMocks());

  it("is false with a graphics card", () => {
    browserDrawsWith("ANGLE (Apple, ANGLE Metal Renderer: Apple M3)");

    expect(drawsWithoutGraphicsCard()).toBe(false);
  });

  it("is true when the browser says drawing would be slow", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    expect(drawsWithoutGraphicsCard()).toBe(true);
  });

  it.each([
    "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0)))",
    "llvmpipe (LLVM 15.0.7, 256 bits)",
    "ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)",
  ])("recognises drawing in software by its name: %s", (rendererName) => {
    browserDrawsWith(rendererName);

    expect(drawsWithoutGraphicsCard()).toBe(true);
  });
});
