import { execFileSync } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const files = [
  ...new Set(
    execFileSync(
      "git",
      ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
      { encoding: "utf8" },
    )
      .split("\0")
      .filter(Boolean),
  ),
];
const forbidden = files.filter(
  (file) =>
    /(^|\/)(\.env($|\.)|node_modules\/|\.vercel\/|credentials[^/]*\.json$)|\.(pem|key|p12|pfx)$/.test(
      file,
    ) && file !== ".env.example",
);
const failures = forbidden.map((file) => ({
  file,
  reason: "forbidden_tracked_path",
}));
const privateValues = [
  process.env.GEMINI_API_KEY,
  process.env.FIREBASE_PRIVATE_KEY,
].filter((value) => value && value.length > 12);
const publicFirebaseKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const signatures = [
  /AIza[A-Za-z0-9_-]{30,}/,
  /gh[pousr]_[A-Za-z0-9]{30,}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
];
let scanned = 0;
async function check(file) {
  const data = await readFile(file);
  const clientBundle = path
    .resolve(file)
    .startsWith(path.resolve(".next/static") + path.sep);
  const text = data.toString("utf8");
  const signatureText =
    clientBundle &&
    publicFirebaseKey &&
    !privateValues.includes(publicFirebaseKey)
      ? text.replaceAll(publicFirebaseKey, "[public-firebase-web-config]")
      : text;
  scanned++;
  if (
    privateValues.some((value) => data.includes(Buffer.from(value))) ||
    signatures.some((pattern) => pattern.test(signatureText))
  )
    failures.push({ file, reason: "credential_material_detected" });
}
for (const file of files) await check(file);
async function checkStatic(directory) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await checkStatic(file);
    else if (/\.(js|json|map|html|css|txt)$/.test(file)) await check(file);
  }
}
await checkStatic(".next/static");
await checkStatic("public");
console.log(
  JSON.stringify({
    ok: failures.length === 0,
    scannedFiles: scanned,
    failures,
  }),
);
if (failures.length) process.exitCode = 1;
