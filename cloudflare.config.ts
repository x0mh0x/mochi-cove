import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "mochi-cove",
    compatibilityDate: "2026-12-16",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "./worker/index.ts",
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    observability: {
      enabled: true,
      logs: {
        enabled: true,
        headSamplingRate: 1,
      },
      traces: {
        enabled: true,
        headSamplingRate: 0.01,
      },
    },
    // Uncomment when deploying to your Cloudflare custom domain:
    // domains: ["island.mh83.in"],
  },
});
