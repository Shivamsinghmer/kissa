import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  // Hosted Chrome renders the 3D scenes on CPU. Avoid competing WebGL contexts.
  workers: process.env.CI ? 1 : undefined,
  use: {
    baseURL: "http://127.0.0.1:3189",
    channel: "chrome",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: "npm run start -- -p 3189",
    url: "http://127.0.0.1:3189",
    env: { KISSA_FIXTURE_MODE: "1", SARVAM_API_KEY: "" },
  },
});
