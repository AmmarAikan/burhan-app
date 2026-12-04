import { spawn } from "node:child_process";
import path from "node:path";
import os from "node:os";
const env = { ...process.env };
if (env.FIREBASE_TEST_SCOPE === "certificates13-1") {
  const p = spawn(
    process.execPath,
    [
      "--conditions=react-server",
      "--import",
      "tsx",
      "--test",
      "--test-concurrency=1",
      "--test-name-pattern=seven-track|rules: verification",
      "tests/firebase/rules.test.ts",
      "tests/firebase/seven-certificates.test.ts",
    ],
    { env, stdio: "inherit", shell: false },
  );
  const code = await new Promise((resolve) => p.on("exit", resolve));
  process.exit(Number(code ?? 1));
}
const fourOnly = env.FIREBASE_TEST_SCOPE === "english-four";
const sevenUi = env.FIREBASE_TEST_SCOPE === "certificates13-1-ui";
const uiuxOnly = env.FIREBASE_TEST_SCOPE === "uiux";
const projectOnly = env.FIREBASE_TEST_SCOPE === "project";
const deletionOnly = env.FIREBASE_TEST_SCOPE === "deletion";
// Product acceptance keeps the account-deletion kill switch false. Destructive
// UI scenarios remain in the separate/default Emulator regression, unchanged.
const productOnly = env.FIREBASE_TEST_SCOPE === "product";
const webPort = env.FIREBASE_TEST_WEB_PORT ?? "3205";
if (
  !/^\d{4,5}$/.test(webPort) ||
  Number(webPort) < 1024 ||
  Number(webPort) > 65535
)
  throw new Error("Invalid local emulator web port");
const webOrigin = `http://127.0.0.1:${webPort}`;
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
if (!sevenUi && env.FIREBASE_TEST_SKIP_API !== "true")
  await run([
    "--conditions=react-server",
    "--import",
    "tsx",
    "--test",
    "--test-concurrency=1",
    ...(fourOnly || uiuxOnly || projectOnly
      ? []
      : [
          "tests/firebase/rules.test.ts",
          "tests/firebase/api.test.ts",
          "tests/firebase/certificates.test.ts",
          "tests/firebase/seven-certificates.test.ts",
        ]),
    ...(uiuxOnly || projectOnly || deletionOnly
      ? []
      : ["tests/firebase/english-four.test.ts"]),
    ...(fourOnly || projectOnly || deletionOnly
      ? []
      : ["tests/firebase/uiux.test.ts"]),
    ...(fourOnly || uiuxOnly || deletionOnly
      ? []
      : ["tests/firebase/project.test.ts"]),
    ...(fourOnly || uiuxOnly || projectOnly
      ? []
      : ["tests/firebase/deletion.test.ts"]),
  ]);
const webEnv = {
  ...env,
  NEXT_PUBLIC_FIREBASE_API_KEY: "demo-emulator-key",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: `127.0.0.1:${webPort}`,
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
    webPort,
  ],
  { env: webEnv, stdio: "inherit", shell: false },
);
try {
  let ready = false;
  for (let i = 0; i < 90; i++) {
    try {
      if ((await fetch(webOrigin + "/dashboard")).ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  if (!ready) throw new Error("Emulator app did not become ready.");
  if (sevenUi)
    await run(
      [
        "node_modules/@playwright/test/cli.js",
        "test",
        "tests/seven-certificates-emulator.spec.ts",
      ],
      {
        ...webEnv,
        RUN_FIREBASE_EMULATOR: "true",
        BASE_URL: webOrigin,
        PW_OUTPUT_DIR:
          env.PW_FIREBASE_OUTPUT_DIR ??
          path.join(os.tmpdir(), "burhan-b131-browser"),
      },
    );
  else
    await run(
      [
        "node_modules/@playwright/test/cli.js",
        "test",
        ...(fourOnly || uiuxOnly || projectOnly || deletionOnly
          ? []
          : [
              "tests/account-emulator.spec.ts",
              "tests/batch12-emulator.spec.ts",
              "tests/seven-certificates-emulator.spec.ts",
            ]),
        ...(uiuxOnly || projectOnly || deletionOnly
          ? []
          : ["tests/english-four-emulator.spec.ts"]),
        ...(fourOnly || projectOnly || deletionOnly
          ? []
          : ["tests/uiux-emulator.spec.ts"]),
        ...(fourOnly || uiuxOnly || deletionOnly
          ? []
          : ["tests/project-emulator.spec.ts"]),
        ...(fourOnly || uiuxOnly || projectOnly || productOnly
          ? []
          : ["tests/account-deletion-emulator.spec.ts"]),
        ...(process.env.FIREBASE_BROWSER_LAST_FAILED === "true"
          ? ["--last-failed"]
          : []),
      ],
      {
        ...webEnv,
        RUN_FIREBASE_EMULATOR: "true",
        BASE_URL: webOrigin,
        PW_OUTPUT_DIR:
          process.env.PW_FIREBASE_OUTPUT_DIR ??
          path.join(os.tmpdir(), "burhan-firebase-browser"),
      },
    );
} finally {
  server.kill("SIGTERM");
}
