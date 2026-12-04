import { createHash } from "node:crypto";
import { z } from "zod";
import type { CloudRecord } from "../../cloud/codec";
import { POLICY_VERSION } from "../policy";
import type { Firestore } from "firebase-admin/firestore";
export const proofRef = (db: Firestore, uid: string, id: string) =>
  db.doc(`users/${uid}/verificationReceipts/${id}`);

export const VERIFIER_VERSION = "sandbox-chromium-ffmpeg-1";
export const CHUNK_BYTES = 3 * 1024 * 1024;
export const SESSION_MS = 180_000;
export const receiptSchema = z
  .object({
    ownerUid: z.string(),
    attemptId: z.string(),
    revision: z.number().int().positive(),
    digest: z.string().regex(/^[a-f0-9]{64}$/),
    policyVersion: z.string(),
    verifierVersion: z.literal(VERIFIER_VERSION),
    verifiedAt: z.iso.datetime(),
    passed: z.literal(true),
    kind: z.enum(["web", "english-four-skills"]),
  })
  .strict();
export type VerificationReceipt = z.infer<typeof receiptSchema>;
export const digest = (r: CloudRecord) =>
  createHash("sha256").update(r.payloadJson).digest("hex");
export function validReceipt(raw: unknown, r: CloudRecord, now = Date.now()) {
  const result = receiptSchema.safeParse(raw);
  if (!result.success) return false;
  const p = result.data;
  return (
    p.ownerUid === r.ownerUid &&
    p.attemptId === r.id &&
    p.revision === r.revision &&
    p.digest === digest(r) &&
    p.kind === r.kind &&
    p.policyVersion === POLICY_VERSION &&
    Date.parse(p.verifiedAt) <= now
  );
}
export function expectedChunk(total: number, index: number) {
  if (
    !Number.isInteger(total) ||
    total < 1 ||
    total > 10 * 1024 * 1024 ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= Math.ceil(total / CHUNK_BYTES)
  )
    throw Error("invalid-chunk");
  return Math.min(CHUNK_BYTES, total - index * CHUNK_BYTES);
}
// Reserve the full hard timeout, including failed/abandoned requests. No refunds
// depend on client assertions or provider usage reporting (which can lag).
export const QUOTA = {
  platformDay: 10,
  platformMonth: 50,
  accountDay: 2,
  accountMonth: 10,
  concurrent: 2,
} as const;
