import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { evaluateRelease } from "./lib/release-guard.mjs";

// Offline diagnostics only: supplied JSON is NOT trusted provenance and cannot
// authorize writes. There is deliberately no command execution or token access.
export async function main(args) {
  if (args.length !== 2 || args[0] !== "--snapshot")
    throw new Error(
      "Usage: node scripts/check-release.mjs --snapshot <packet.json> (offline, no writes)",
    );
  const policy = JSON.parse(
    await readFile(
      new URL("../config/release-policy.json", import.meta.url),
      "utf8",
    ),
  );
  const packet = JSON.parse(await readFile(resolve(args[1]), "utf8"));
  const result = evaluateRelease(policy, packet.snapshot, packet.attestations, {
    operation: packet.operation,
  });
  return {
    ...result,
    mode: "OFFLINE_DIAGNOSTIC",
    executionAuthorized: false,
    provenance: "UNVERIFIED_INPUT",
  };
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const result = await main(process.argv.slice(2));
    console.log(JSON.stringify(result, null, 2));
    if (!result.allowed) process.exitCode = 1;
  } catch {
    console.error(
      JSON.stringify({
        allowed: false,
        executionAuthorized: false,
        violations: ["INPUT_OR_ADAPTER_UNAVAILABLE"],
      }),
    );
    process.exitCode = 1;
  }
}
