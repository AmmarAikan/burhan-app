import "server-only";
import type { Firestore, Transaction } from "firebase-admin/firestore";
import { AccountError, accountOwner, adminServices } from "../firebase/admin";

export const DELETION_CONFIRMATION = "حذف حسابي نهائيًا";
// 20 x the maximum 180KB payload stays below Firestore's 10MiB transaction
// limit, with room for metadata and indexes. Count alone is not the only limit.
const BATCH_SIZE = 20;
export function deletionRef(db: Firestore, uid: string) {
  return db.doc("accountDeletions/" + uid);
}

// Read this fence inside EVERY write transaction, including profile creation.
// Checking Auth after that read also prevents a previously verified request from
// recreating data after the final fence has been removed.
export async function writableAccount(
  t: Transaction,
  db: Firestore,
  uid: string,
) {
  if ((await t.get(deletionRef(db, uid))).exists)
    throw new AccountError(409, "account-deleting");
  try {
    await adminServices().auth.getUser(uid);
  } catch (error) {
    if (authMissing(error)) throw new AccountError(401, "unauthenticated");
    throw error;
  }
}
function authMissing(error: unknown) {
  return (error as { code?: string })?.code === "auth/user-not-found";
}

export async function deletionStatus(request: Request) {
  const { uid, db, deletedIdentity } = await accountOwner(request, true);
  const pending = (await deletionRef(db, uid).get()).exists;
  return {
    status: pending ? "pending" : deletedIdentity ? "deleted" : "active",
  };
}

export async function deleteAccount(request: Request) {
  const { uid, token, db, deletedIdentity } = await accountOwner(request, true);
  const ref = deletionRef(db, uid);
  if (deletedIdentity) {
    // This only acknowledges an already deleted identity and removes the
    // completed journal. No account data may be deleted without recent auth.
    const job = await ref.get();
    if (job.exists && job.get("phase") !== "auth")
      throw new AccountError(503, "deletion-retry");
    try {
      await ref.delete();
    } catch {
      throw new AccountError(503, "deletion-retry");
    }
    return { status: "deleted" };
  }
  const now = Math.floor(Date.now() / 1000);
  // iat is merely token refresh time; only auth_time proves recent sign-in.
  if (
    !Number.isInteger(token.auth_time) ||
    token.auth_time > now ||
    now - token.auth_time > 300
  )
    throw new AccountError(401, "reauthentication-required");
  try {
    await db.runTransaction(async (t) => {
      if ((await t.get(ref)).exists) return;
      // Verify again while holding the transaction's fence read.
      await adminServices().auth.getUser(uid);
      t.create(ref, { phase: "attempts", startedAt: new Date().toISOString() });
    });
    const remaining = await db.runTransaction(async (t) => {
      const job = await t.get(ref);
      if (!job.exists || job.get("phase") === "auth") return false;
      const attempts = await t.get(
        db.collection("users/" + uid + "/attempts").limit(BATCH_SIZE),
      );
      for (const doc of attempts.docs) t.delete(doc.ref);
      if (attempts.size === BATCH_SIZE) return true;
      t.delete(db.doc("users/" + uid));
      t.update(ref, { phase: "auth" });
      return false;
    });
    if (remaining) return { status: "pending" };
    try {
      await adminServices().auth.deleteUser(uid);
    } catch (error) {
      if (!authMissing(error)) throw error;
    }
    await ref.delete();
    return { status: "deleted" };
  } catch (error) {
    if (error instanceof AccountError) throw error;
    // No payloads, credentials or raw infrastructure errors enter the journal
    // or response. Committed batches stay deleted; the fence survives failures.
    throw new AccountError(503, "deletion-retry");
  }
}
