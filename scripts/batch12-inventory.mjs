import { execFileSync } from "node:child_process";
import { readFile, writeFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
const root = process.cwd();
const baseline = path.join(
  process.env.USERPROFILE ?? "",
  ".codex/tmp/burhan-batch12/preexisting",
);
const git = (args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  })
    .split("\0")
    .filter(Boolean);
const changed = [
  ...new Set([
    ...git(["diff", "--name-only", "-z"]),
    ...git(["ls-files", "--others", "--exclude-standard", "-z"]),
  ]),
].filter((p) => p !== "docs/validation/batch12/inventory.json");
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const files = [];
for (const file of changed) {
  const bytes = await readFile(path.join(root, file));
  let original;
  try {
    original = sha(await readFile(path.join(baseline, file)));
  } catch {}
  files.push({
    file,
    bytes: bytes.length,
    sha256: sha(bytes),
    state: original
      ? original === sha(bytes)
        ? "carried-unchanged"
        : "carried-and-updated"
      : "batch12-change",
  });
}
const baselinePresent = await stat(baseline).then(
  () => true,
  () => false,
);
const result = {
  branch: execFileSync("git", ["branch", "--show-current"], {
    encoding: "utf8",
  }).trim(),
  head: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  baselinePresent,
  files,
};
await writeFile(
  "docs/validation/batch12/inventory.json",
  JSON.stringify(result, null, 2),
);
console.log(
  JSON.stringify({
    branch: result.branch,
    head: result.head,
    baselinePresent,
    changed: files.filter((f) => f.state !== "carried-unchanged").length,
    carriedUnchanged: files.filter((f) => f.state === "carried-unchanged")
      .length,
  }),
);
