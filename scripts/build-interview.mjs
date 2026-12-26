import { build } from "esbuild";
// The upstream SDK prints its signed socket URL. Strip diagnostics from this
// private bundle only, leaving application logging and other vendors alone.
await build({
  entryPoints: ["@sarvam/voice-agents-sdk/browser"],
  platform: "browser",
  bundle: true,
  format: "esm",
  drop: ["console"],
  minify: true,
  outfile: "components/studio/interview.generated.js",
});
