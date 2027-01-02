import type { NextConfig } from "next";
import {
  PHASE_DEVELOPMENT_SERVER,
  PHASE_PRODUCTION_BUILD,
} from "next/constants";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // AskGPT's case study became GPTForVideo; its old address was already public.
  redirects: async () => [
    {
      source: "/askgpt",
      has: [{ type: "host", value: "projects\\..*" }],
      destination: "/gpt-for-video",
      permanent: true,
    },
    {
      source: "/projects/askgpt",
      destination: "/projects/gpt-for-video",
      permanent: true,
    },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Velite compiles content/ into .velite/ before Next starts. Its webpack plugin doesn't run
// under Turbopack, so it is started here instead; the env flag stops Next's worker processes,
// which re-load this file, from starting it again.
export default async function createNextConfig(
  phase: string,
): Promise<NextConfig> {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;
  const isBuild = phase === PHASE_PRODUCTION_BUILD;
  if ((isDev || isBuild) && !process.env.VELITE_STARTED) {
    process.env.VELITE_STARTED = "1";
    const { build } = await import("velite");
    // Strict in builds so an invalid content file fails the deploy instead of silently vanishing.
    await build({ watch: isDev, clean: !isDev, strict: isBuild });
  }
  return nextConfig;
}
