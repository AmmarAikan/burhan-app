import { expect, it } from "vitest";
import { completedWeb } from "../../../../tests/seven-track-fixtures";
import { completedFour } from "../../../../tests/english-four-fixture";
import { verifyCompletion, verifyCompletionEvidence } from "../eligibility";
import { curriculum, POLICY_VERSION } from "../policy";
import {
  CHUNK_BYTES,
  digest,
  expectedChunk,
  validReceipt,
  VERIFIER_VERSION,
} from "./model";
import { recordSchema } from "../../cloud/codec";
const record = (kind: "web" | "english-four-skills") => {
  const p = kind === "web" ? completedWeb() : completedFour();
  return recordSchema.parse({
    schemaVersion: 1,
    ownerUid: "owner",
    id: p.id,
    kind,
    revision: 1,
    state: "complete",
    createdAt: "2026-12-02T00:00:00.000Z",
    updatedAt: "2026-12-02T00:00:00.000Z",
    payloadJson: JSON.stringify(p),
  });
};
it("both new tracks require server proof; valid owner/revision/policy-bound proof qualifies unchanged evidence", () => {
  for (const kind of ["web", "english-four-skills"] as const) {
    const r = record(kind),
      p = curriculum.find((p) => p.kind === kind)!;
    expect(verifyCompletionEvidence(r, "owner", p).id).toBe(r.id);
    expect(() => verifyCompletion(r, "owner", p)).toThrow(
      "server-proof-required",
    );
    const proof = {
      ownerUid: "owner",
      attemptId: r.id,
      revision: r.revision,
      digest: digest(r),
      kind,
      policyVersion: POLICY_VERSION,
      verifierVersion: VERIFIER_VERSION,
      verifiedAt: new Date().toISOString(),
      passed: true,
    };
    expect(verifyCompletion(r, "owner", p, Date.now(), proof)).toEqual(r);
    for (const patch of [
      { ownerUid: "other" },
      { attemptId: "other" },
      { revision: 2 },
      { digest: "0".repeat(64) },
      { policyVersion: "old" },
      { verifierVersion: "old" },
      { kind: "data" },
      { passed: false },
      { verifiedAt: "2099-01-01T00:00:00.000Z" },
    ]) {
      expect(validReceipt({ ...proof, ...patch }, r)).toBe(false);
      expect(() =>
        verifyCompletion(r, "owner", p, Date.now(), { ...proof, ...patch }),
      ).toThrow();
    }
  }
});
it("preserves 10MiB and exact ordered chunk boundaries including the final short chunk", () => {
  const total = 10 * 1024 * 1024;
  expect([0, 1, 2, 3].map((i) => expectedChunk(total, i))).toEqual([
    CHUNK_BYTES,
    CHUNK_BYTES,
    CHUNK_BYTES,
    1024 * 1024,
  ]);
  for (const [bytes, index] of [
    [total, 4],
    [total, -1],
    [total, 0.5],
    [total + 1, 0],
    [0, 0],
  ])
    expect(() => expectedChunk(bytes, index)).toThrow();
});
