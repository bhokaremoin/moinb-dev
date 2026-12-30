// @vitest-environment node
import {
  PHASE_DEVELOPMENT_SERVER,
  PHASE_PRODUCTION_BUILD,
  PHASE_PRODUCTION_SERVER,
} from "next/constants";
import { build } from "velite";
import { beforeEach, describe, expect, it, vi } from "vitest";

import createNextConfig from "./next.config";

vi.mock("velite", () => ({ build: vi.fn() }));

describe("compiling content when Next starts", () => {
  beforeEach(() => {
    vi.mocked(build).mockClear();
    vi.stubEnv("VELITE_STARTED", undefined);
  });

  it("compiles and watches the content for the dev server", async () => {
    await createNextConfig(PHASE_DEVELOPMENT_SERVER);

    expect(build).toHaveBeenCalledExactlyOnceWith({
      watch: true,
      clean: false,
      strict: false,
    });
  });

  it("compiles the content once, strictly, for a production build", async () => {
    await createNextConfig(PHASE_PRODUCTION_BUILD);
    await createNextConfig(PHASE_PRODUCTION_BUILD);

    expect(build).toHaveBeenCalledExactlyOnceWith({
      watch: false,
      clean: true,
      strict: true,
    });
  });

  it("leaves the content alone when serving a finished build", async () => {
    await createNextConfig(PHASE_PRODUCTION_SERVER);

    expect(build).not.toHaveBeenCalled();
  });
});
