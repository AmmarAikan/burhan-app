import { spawn } from "node:child_process";
const env = process.env;
if (
  env.FIREBASE_TEST_MODE !== "1" ||
  env.FIREBASE_PROJECT_ID !== "demo-burhan" ||
  env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099" ||
  env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080" ||
  env.VERCEL
)
  throw Error("Local demo-burhan Emulators required");
async function run(args, extra = {}) {
  await new Promise((resolve, reject) => {
    const p = spawn(process.execPath, args, {
      env: { ...env, ...extra },
      stdio: "inherit",
      shell: false,
    });
    p.on("error", reject);
    p.on("exit", (code) =>
      code === 0 ? resolve() : reject(Error("Certificate acceptance failed")),
    );
  });
}
// Rules tests reset ONLY the demo Emulator. Seed/issue afterward so review data survives.
await run([
  "--conditions=react-server",
  "--import",
  "tsx",
  "--test",
  "tests/firebase/rules.test.ts",
]);
await run([
  "--conditions=react-server",
  "--import",
  "tsx",
  "--test",
  "tests/firebase/certificates.test.ts",
]);
if (env.CERTIFICATE_BROWSER_ORIGIN) {
  const url = new URL(env.CERTIFICATE_BROWSER_ORIGIN);
  if (url.hostname !== "127.0.0.1" || url.protocol !== "http:")
    throw Error("Local browser origin required");
  await run(
    [
      "node_modules/@playwright/test/cli.js",
      "test",
      "tests/certificates-final-emulator.spec.ts",
    ],
    { RUN_FIREBASE_EMULATOR: "true", BASE_URL: url.origin },
  );
}
