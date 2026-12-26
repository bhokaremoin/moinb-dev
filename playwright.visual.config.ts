import { defineConfig, devices } from "@playwright/test";

import { E2E_ROOT_DOMAIN, productionServer } from "./playwright.server";

// Screenshots for the visual-review skill. Kept out of playwright.config.ts so e2e and CI never run it.
export default defineConfig({
  testDir: "./visual",
  testMatch: "**/*.visual.ts",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: `http://${E2E_ROOT_DOMAIN}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: productionServer,
});
