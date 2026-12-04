import { build } from "esbuild";
import { writeFile } from "node:fs/promises";
const result = await build({
  entryPoints: ["src/lib/web-task/preview.ts"],
  bundle: true,
  write: false,
  format: "iife",
  globalName: "BurhanWebVerifier",
  platform: "browser",
  minify: true,
  target: "chrome120",
});
await writeFile(
  "src/lib/certificates/verification/web-checks.generated.json",
  JSON.stringify(result.outputFiles[0].text),
);
