import { mkdir, rmdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { evaluateRelease } from "./lib/release-guard.mjs";

// Same-machine lock only. A future CI adapter MUST additionally hold the single
// burhan-release workflow concurrency lock and disable independent alias writers.
export async function withReleaseLock(projectId, task, parent = tmpdir()) {
  const key = createHash("sha256").update(projectId).digest("hex");
  const path = join(parent, `burhan-release-${key}.lock`);
  await mkdir(path); // EEXIST fails closed; never steal/delete a stale lock.
  try {
    return await task();
  } finally {
    await rmdir(path);
  }
}

// No live writer adapter or --execute CLI is installed by this local-only change.
// verifyAttestations must independently verify CI, exact source and owner approval.
export async function runControlledRelease(policy, io, options = {}) {
  const operation = options.operation ?? "promote";
  const inspect = async (phase) => {
    const snapshot = await io.readSnapshot();
    const proofs = await io.verifyAttestations(snapshot);
    const decision = evaluateRelease(policy, snapshot, proofs, {
      operation,
      phase,
      now: options.now,
    });
    if (!decision.allowed)
      throw new Error(`Release blocked: ${decision.violations.join(",")}`);
    return snapshot;
  };
  const task = async () => {
    const before = await inspect("before");
    if (options.execute !== true)
      return { status: "DRY_RUN", target: before.candidate.id, operation };
    if (options.authorizedController !== true)
      throw new Error("Release blocked: AUTHORIZED_CONTROLLER_REQUIRED");
    const fresh = await inspect("before");
    if (
      JSON.stringify(fresh.candidate) !== JSON.stringify(before.candidate) ||
      JSON.stringify(fresh.aliases) !== JSON.stringify(before.aliases)
    )
      throw new Error("Release blocked: CONCURRENT_CHANGE");
    // No automatic rollback to a possibly stale target. On partial failure stop;
    // a rollback is a separate guarded operation with fresh approval/evidence.
    await io.promote(fresh.candidate.id, operation);
    for (const alias of policy.mutableAliases) {
      const current = await io.readSnapshot();
      const proof = await io.verifyAttestations(current);
      const gate = evaluateRelease(policy, current, proof, {
        operation,
        phase: "before",
        now: options.now,
      });
      if (
        !gate.allowed ||
        JSON.stringify(current.candidate) !== JSON.stringify(fresh.candidate)
      )
        throw new Error("Release blocked: DRIFT_DURING_PROMOTION");
      await io.assignAlias(alias, fresh.candidate.id);
    }
    await inspect("after");
    return { status: "VERIFIED", target: fresh.candidate.id, operation };
  };
  return withReleaseLock(policy.projectId, task, options.lockParent);
}
