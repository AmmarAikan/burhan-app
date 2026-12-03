import "server-only";
import { journeyProgress } from "../assessment/progress";
import { validateFourServer } from "../english-four/listening-server";
import { createHash } from "node:crypto";
import { AccountError, accountOwner } from "../firebase/admin";
import { writableAccount } from "./deletion";
import {
  parsePayload,
  payloadComplete,
  profileSchema,
  recordSchema,
  saveRequestSchema,
} from "./codec";
export async function saveCloud(request: Request, body: unknown) {
  const { uid, db } = await accountOwner(request),
    input = saveRequestSchema.parse(body);
  const payload = parsePayload(input.kind, input.payload),
    payloadJson = JSON.stringify(payload);
  if (input.kind === "english-four-skills") validateFourServer(payload);
  if (input.kind === "marketing-classic") {
    if (
      input.id !==
      "classic-" + createHash("sha256").update(payloadJson).digest("hex")
    )
      throw new AccountError(400, "invalid-id");
  } else if ((payload as { id: string }).id !== input.id)
    throw new AccountError(400, "invalid-id");
  const ref = db.doc("users/" + uid + "/attempts/" + input.id);
  return db.runTransaction(async (transaction) => {
    await writableAccount(transaction, db, uid);
    const existing = await transaction.get(ref);
    const previous = existing.exists
      ? recordSchema.parse(existing.data())
      : null;
    if (previous && previous.ownerUid !== uid)
      throw new AccountError(403, "forbidden");
    if (
      previous &&
      previous.payloadJson === payloadJson &&
      previous.kind === input.kind
    )
      return { record: previous, unchanged: true };
    if ((previous?.revision ?? 0) !== input.expectedRevision)
      throw new AccountError(409, "conflict");
    if (previous && previous.kind !== input.kind)
      throw new AccountError(409, "conflict");
    const now = new Date().toISOString();
    const record = recordSchema.parse({
      schemaVersion: 1,
      ownerUid: uid,
      id: input.id,
      kind: input.kind,
      revision: (previous?.revision ?? 0) + 1,
      createdAt: previous?.createdAt ?? now,
      updatedAt: now,
      state: payloadComplete(input.kind, payload) ? "complete" : "in-progress",
      payloadJson,
    });
    transaction.set(ref, record);
    return { record, unchanged: false };
  });
}
export async function getCloud(request: Request, id: string) {
  recordSchema.shape.id.parse(id);
  const { uid, db } = await accountOwner(request),
    snap = await db.doc("users/" + uid + "/attempts/" + id).get();
  if (!snap.exists) throw new AccountError(404, "missing");
  const record = recordSchema.parse(snap.data());
  if (record.kind === "english-four-skills")
    validateFourServer(JSON.parse(record.payloadJson));
  if (record.ownerUid !== uid) throw new AccountError(403, "forbidden");
  return record;
}
export async function listCloud(request: Request) {
  const { uid, db } = await accountOwner(request);
  let query = db
    .collection("users/" + uid + "/attempts")
    .orderBy("updatedAt", "desc")
    .limit(20);
  const cursor = new URL(request.url).searchParams.get("cursor");
  if (cursor) {
    recordSchema.shape.id.parse(cursor);
    const doc = await db.doc("users/" + uid + "/attempts/" + cursor).get();
    if (!doc.exists) throw new AccountError(400, "invalid-cursor");
    query = query.startAfter(doc);
  }
  const snapshot = await query.get();
  return {
    items: snapshot.docs.map((d) => {
      const record = recordSchema.parse(d.data());
      if (record.kind === "english-four-skills")
        validateFourServer(JSON.parse(record.payloadJson));
      const { payloadJson: _, ...summary } = record;
      void _;
      if (summary.ownerUid !== uid) throw new AccountError(403, "forbidden");
      const { completed, total, percent } = journeyProgress(
        record.kind,
        JSON.parse(record.payloadJson),
      );
      return { ...summary, progress: { completed, total, percent } };
    }),
    cursor: snapshot.size === 20 ? snapshot.docs.at(-1)!.id : null,
  };
}
export async function deleteCloud(
  request: Request,
  id: string,
  revision: number,
) {
  const { uid, db } = await accountOwner(request);
  recordSchema.shape.id.parse(id);
  const ref = db.doc("users/" + uid + "/attempts/" + id);
  await db.runTransaction(async (t) => {
    await writableAccount(t, db, uid);
    const s = await t.get(ref);
    if (!s.exists) throw new AccountError(404, "missing");
    const r = recordSchema.parse(s.data());
    if (r.ownerUid !== uid) throw new AccountError(403, "forbidden");
    if (r.revision !== revision) throw new AccountError(409, "conflict");
    t.delete(ref);
  });
}
export async function userProfile(
  request: Request,
  preference?: "candidate" | "learner" | "company-representative",
) {
  const { uid, token, db } = await accountOwner(request),
    ref = db.doc("users/" + uid);
  return db.runTransaction(async (t) => {
    await writableAccount(t, db, uid);
    const existing = await t.get(ref),
      old = existing.exists ? profileSchema.parse(existing.data()) : null,
      now = new Date().toISOString();
    const profile = profileSchema.parse({
      schemaVersion: 1,
      uid,
      displayName: String(token.name ?? "").slice(0, 200),
      photoURL: String(token.picture ?? "").slice(0, 2000),
      email: String(token.email ?? "").slice(0, 320),
      createdAt: old?.createdAt ?? now,
      updatedAt: now,
      preference: preference ?? old?.preference ?? "candidate",
    });
    t.set(ref, profile);
    return profile;
  });
}
