import { spawn } from "node:child_process";
const cli = "node_modules/firebase-tools/lib/bin/firebase.js";
const env = {
  ...process.env,
  FIREBASE_TEST_MODE: "1",
  FIREBASE_PROJECT_ID: "demo-burhan",
  FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
  FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
  GCLOUD_PROJECT: "demo-burhan",
  JAVA_TOOL_OPTIONS: "-Dfile.encoding=UTF-8",
};
if (process.env.VERCEL)
  throw new Error("Emulator tests must run locally or in CI.");
const child = spawn(
  process.execPath,
  [
    cli,
    "emulators:exec",
    "--project",
    "demo-burhan",
    "--only",
    "auth,firestore",
    "node scripts/emulator-checks.mjs",
  ],
  { env, stdio: "inherit", shell: false },
);
child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
