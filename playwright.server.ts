import type { PlaywrightTestConfig } from "@playwright/test";

const PORT = 3200;
export const E2E_ROOT_DOMAIN = `moinb.localhost:${PORT}`;

// Tests run against a production build so they see real prerendering and the proxy.
export const productionServer: PlaywrightTestConfig["webServer"] = {
  command: `npm run build && npx next start -p ${PORT}`,
  url: `http://${E2E_ROOT_DOMAIN}`,
  env: { NEXT_PUBLIC_ROOT_DOMAIN: E2E_ROOT_DOMAIN, SAMPLE_POSTS: "true" },
  reuseExistingServer: !process.env.CI,
  timeout: 240_000,
};
