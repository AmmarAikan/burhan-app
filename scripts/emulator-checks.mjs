import { spawn } from "node:child_process";
import path from "node:path";
import os from "node:os";
const env = { ...process.env };
const fourOnly = env.FIREBASE_TEST_SCOPE === "english-four";
async function run(args, extra = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, args, {
      env: { ...env, ...extra },
      stdio: "inherit",
      shell: false,
    });
    p.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error("Emulator check failed")),
    );
    p.on("error", reject);
  });
}
if (env.FIREBASE_TEST_SKIP_API !== "true") await run([
  "--conditions=react-server",
  "--import",
  "tsx",
  "--test",
  "--test-concurrency=1",
  ...(fourOnly ? [] : ["tests/firebase/rules.test.ts", "tests/firebase/api.test.ts"]),
  "tests/firebase/english-four.test.ts",
]);
const webEnv = {
  ...env,
  NEXT_PUBLIC_FIREBASE_API_KEY: "demo-emulator-key",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "127.0.0.1:3205",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-burhan",
  NEXT_PUBLIC_FIREBASE_APP_ID: "demo-burhan-web",
  NEXT_PUBLIC_FIREBASE_EMULATOR: "true",
};
const server = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "dev",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3205",
  ],
  { env: webEnv, stdio: "inherit", shell: false },
);
try {
  let ready = false;
  for (let i = 0; i < 90; i++) {
    try {
      if ((await fetch("http://127.0.0.1:3205/dashboard")).ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  if (!ready) throw new Error("Emulator app did not become ready.");
  await run(
    [
      "node_modules/@playwright/test/cli.js",
      "test",
      ...(fourOnly ? [] : ["tests/account-emulator.spec.ts"]),
      "tests/english-four-emulator.spec.ts",
    ],
    {
      ...webEnv,
      RUN_FIREBASE_EMULATOR: "true",
      BASE_URL: "http://127.0.0.1:3205",
      PW_OUTPUT_DIR:
        process.env.PW_FIREBASE_OUTPUT_DIR ??
        path.join(os.tmpdir(), "burhan-firebase-browser"),
    },
  );
} finally {
  server.kill("SIGTERM");
}
