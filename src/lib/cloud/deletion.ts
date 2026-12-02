import "server-only";
import { z } from "zod";
import type { Firestore, Transaction } from "firebase-admin/firestore";
import { AccountError, accountOwner, adminServices } from "../firebase/admin";
import {
  deletionAllowedForUid,
  recentGoogleAuthentication,
} from "./deletion-policy";
export { DELETION_CONFIRMATION } from "./deletion-policy";

// Valid account payloads are capped at 180KB; 20 stay below the 10MiB
// transaction limit, with room for metadata and indexes. No payload is journaled.
const BATCH_SIZE = 20;
const journalSchema = z
  .object({ phase: z.enum(["attempts", "auth"]), startedAt: z.iso.datetime() })
  .strict();
export function deletionRef(db: Firestore, uid: string) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid))
    throw new AccountError(400, "invalid-id");
  return db.doc("accountDeletions/" + uid);
}
function readJournal(data: unknown) {
  const result = journalSchema.safeParse(data);
  if (!result.success)
    throw new AccountError(503, "deletion-recovery-required");
  return result.data;
}
function authMissing(error: unknown) {
  return (error as { code?: string })?.code === "auth/user-not-found";
}

// Must be read inside EVERY write transaction, including profile creation.
// The same fence read conflicts with deletion initiation; a fresh Auth lookup
// also prevents writes verified before deletion from recreating data afterward.
export async function writableAccount(
  t: Transaction,
  db: Firestore,
  uid: string,
) {
  if ((await t.get(deletionRef(db, uid))).exists)
    throw new AccountError(409, "account-deleting");
  try {
    if ((await adminServices().auth.getUser(uid)).disabled)
      throw new AccountError(401, "unauthenticated");
  } catch (error) {
    if (authMissing(error)) throw new AccountError(401, "unauthenticated");
    throw error;
  }
}
export async function deletionStatus(request: Request) {
  const { uid, db } = await accountOwner(request);
  const job = await deletionRef(db, uid).get();
  if (job.exists) readJournal(job.data());
  return {
    status: job.exists ? "pending" : "active",
    enabled: deletionAllowedForUid(process.env, uid),
  };
}

// Private server/operator recovery primitive, NEVER exposed as a UID-taking API.
// Both inspect and finalize refuse live identities, surviving data, unknown jobs
// and changed operation identity. It can only remove a completed minimal fence.
export async function recoverCompletedDeletion(
  uid: string,
  expectedStartedAt: string,
  finalize = false,
) {
  z.iso.datetime().parse(expectedStartedAt);
  const { auth, db } = adminServices(),
    ref = deletionRef(db, uid);
  return db.runTransaction(async (t) => {
    const job = await t.get(ref),
      profile = await t.get(db.doc("users/" + uid));
    const attempts = await t.get(
      db.collection("users/" + uid + "/attempts").limit(1),
    );
    try {
      await auth.getUser(uid);
      throw new AccountError(409, "identity-still-exists");
    } catch (error) {
      if (!authMissing(error)) throw error;
    }
    if (profile.exists || !attempts.empty)
      throw new AccountError(409, "account-data-remains");
    if (!job.exists)
      return { status: "deleted" as const, journalRemoved: false };
    const data = readJournal(job.data());
    if (data.phase !== "auth" || data.startedAt !== expectedStartedAt)
      throw new AccountError(409, "deletion-operation-mismatch");
    if (finalize) t.delete(ref);
    return {
      status: finalize ? ("deleted" as const) : ("cleanup-required" as const),
      journalRemoved: finalize,
    };
  });
}

export async function deleteAccount(request: Request) {
  // Keep strict SDK signature/expiry/revocation/disabled-user checks. There is
  // deliberately NO missing-user fallback and NO unverified JWT claim decoding.
  const { uid, token, db } = await accountOwner(request);
  if (!deletionAllowedForUid(process.env, uid))
    throw new AccountError(503, "deletion-disabled");
  if (!recentGoogleAuthentication(token, Math.floor(Date.now() / 1000)))
    throw new AccountError(401, "reauthentication-required");
  const ref = deletionRef(db, uid),
    { auth } = adminServices();
  try {
    const startedAt = await db.runTransaction(async (t) => {
      const existing = await t.get(ref);
      if (existing.exists) return readJournal(existing.data()).startedAt;
      if ((await auth.getUser(uid)).disabled)
        throw new AccountError(401, "unauthenticated");
      const at = new Date().toISOString();
      t.create(ref, { phase: "attempts", startedAt: at });
      return at;
    });
    const remaining = await db.runTransaction(async (t) => {
      const job = await t.get(ref);
      if (!job.exists) throw new AccountError(503, "deletion-retry");
      const data = readJournal(job.data());
      if (data.startedAt !== startedAt)
        throw new AccountError(503, "deletion-recovery-required");
      if (data.phase === "auth") return false;
      const attempts = await t.get(
        db.collection("users/" + uid + "/attempts").limit(BATCH_SIZE),
      );
      for (const doc of attempts.docs) t.delete(doc.ref);
      if (attempts.size === BATCH_SIZE) return true;
      t.delete(db.doc("users/" + uid));
      t.update(ref, { phase: "auth" });
      return false;
    });
    if (remaining) return { status: "pending" as const };
    // A retry with a still-live identity must find NO residual records before
    // deleting Auth. This also detects unexpected drift instead of hiding it.
    const [profile, attempts] = await Promise.all([
      db.doc("users/" + uid).get(),
      db
        .collection("users/" + uid + "/attempts")
        .limit(1)
        .get(),
    ]);
    if (profile.exists || !attempts.empty)
      throw new AccountError(503, "deletion-recovery-required");
    try {
      await auth.deleteUser(uid);
    } catch (error) {
      if (!authMissing(error)) throw error;
    }
    await recoverCompletedDeletion(uid, startedAt, true);
    return { status: "deleted" as const };
  } catch (error) {
    if (error instanceof AccountError) throw error;
    // Acknowledgement is not success. Committed batches stay deleted and the
    // durable fence remains across outages; no credentials/raw errors leak.
    throw new AccountError(503, "deletion-retry");
  }
}
