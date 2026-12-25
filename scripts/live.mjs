import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
if (!existsSync("private/courtyard.wav")) {
  console.error("Generate the synthetic clip first. See TESTING.md.");
  process.exit(1);
}
const result = spawnSync(
  process.execPath,
  [
    "--env-file=.env.local",
    "node_modules/vitest/vitest.mjs",
    "run",
    "integration",
    "--reporter=verbose",
  ],
  { stdio: "inherit", env: { ...process.env, KISSA_LIVE_TESTS: "1" } },
);
process.exitCode = result.status ?? 1;
