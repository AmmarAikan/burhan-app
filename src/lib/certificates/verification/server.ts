import "server-only";
import { randomUUID } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import { z } from "zod";
import { AccountError, accountOwner } from "../../firebase/admin";
import { writableAccount } from "../../cloud/deletion";
import { recordSchema } from "../../cloud/codec";
import { curriculum, POLICY_VERSION } from "../policy";
import { verifyCompletionEvidence } from "../eligibility";
import {
  digest,
  expectedChunk,
  QUOTA,
  SESSION_MS,
  validReceipt,
  VERIFIER_VERSION,
  proofRef,
} from "./model";
import {
  createVerifier,
  getVerifier,
  runVerifier,
  stopVerifier,
  ProviderLimitError,
} from "./sandbox";
import { validateFourServer } from "../../english-four/listening-server";

const inputSchema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("start"),
      attemptId: recordSchema.shape.id,
      consent: z.boolean().optional(),
    })
    .strict(),
  z
    .object({ action: z.enum(["finish", "cancel"]), sessionId: z.uuid() })
    .strict(),
]);
const sessionSchema = z
  .object({
    id: z.uuid(),
    ownerUid: z.string(),
    attemptId: recordSchema.shape.id,
    revision: z.number(),
    digest: z.string(),
    name: z.string(),
    expires: z.number(),
    next: z.number().int(),
    bytes: z.number().int(),
    state: z.enum(["ready", "writing", "verifying", "done", "failed"]),
    lock: z.string().nullable(),
  })
  .strict();
type Session = z.infer<typeof sessionSchema>;
type Lease = { name: string; owner: string; until: number };
const sessionRef = (db: Firestore, uid: string, id: string) =>
  db.doc(`users/${uid}/verificationSessions/${id}`);
const quotaRef = (db: Firestore) => db.doc("verificationControl/sandbox");
const accountQuota = (db: Firestore, uid: string) =>
  db.doc(`users/${uid}/verificationControl/quota`);
const attemptRef = (db: Firestore, uid: string, id: string) =>
  db.doc(`users/${uid}/attempts/${id}`);
function candidate(raw: unknown, uid: string) {
  const r = recordSchema.parse(raw),
    p = curriculum.find((p) => p.kind === r.kind);
  if (!p || !["web", "english-four-skills"].includes(r.kind))
    throw new AccountError(400, "invalid-verification-track");
  try {
    return verifyCompletionEvidence(r, uid, p);
  } catch {
    throw new AccountError(409, "completion-requirements-not-met");
  }
}
function counter(raw: Record<string, unknown> | undefined, now: number) {
  const day = new Date(now).toISOString().slice(0, 10);
  const start =
    typeof raw?.start === "number" && now - raw.start < 30 * 86400000
      ? raw.start
      : now;
  return {
    start,
    month: start === raw?.start ? Number(raw?.month ?? 0) : 0,
    day,
    today: raw?.day === day ? Number(raw?.today ?? 0) : 0,
  };
}
async function release(
  db: Firestore,
  uid: string,
  s: Session,
  failed: boolean,
  stopped: boolean,
) {
  await db.runTransaction(async (t) => {
    const [q, a, live] = await Promise.all([
      t.get(quotaRef(db)),
      t.get(accountQuota(db, uid)),
      t.get(sessionRef(db, uid, s.id)),
    ]);
    const leases = (q.data()?.leases ?? []) as Lease[];
    t.set(
      quotaRef(db),
      { leases: stopped ? leases.filter((l) => l.name !== s.name) : leases },
      { merge: true },
    );
    if (stopped && a.data()?.active === s.name)
      t.set(accountQuota(db, uid), { active: null, until: 0 }, { merge: true });
    if (live.exists)
      t.update(live.ref, { state: failed ? "failed" : "done", lock: null });
  });
}
async function cleanup(db: Firestore, uid: string, s: Session, failed = true) {
  const stopped = await stopVerifier(s.name);
  await release(db, uid, s, failed, stopped);
}
async function finish(
  db: Firestore,
  uid: string,
  s: Session,
  request: Request,
) {
  let failed = true,
    acquired = false;
  const onAbort = () => {
    void stopVerifier(s.name);
  };
  try {
    request.signal.throwIfAborted();
    const r = await db.runTransaction(async (t) => {
      await writableAccount(t, db, uid);
      const [live, attempt] = await Promise.all([
        t.get(sessionRef(db, uid, s.id)),
        t.get(attemptRef(db, uid, s.attemptId)),
      ]);
      const current = sessionSchema.parse(live.data()),
        r = candidate(attempt.data(), uid);
      if (
        current.state !== "ready" ||
        current.expires <= Date.now() ||
        current.revision !== r.revision ||
        current.digest !== digest(r) ||
        (r.kind === "english-four-skills" &&
          current.next !== Math.ceil(current.bytes / (3 * 1024 * 1024)))
      )
        throw new AccountError(409, "verification-expired-or-incomplete");
      t.update(live.ref, { state: "verifying" });
      return r;
    });
    acquired = true;
    request.signal.addEventListener("abort", onAbort, { once: true });
    const sandbox = await getVerifier(s.name),
      p = JSON.parse(r.payloadJson);
    await runVerifier(
      sandbox,
      r.kind === "web"
        ? {
            kind: r.kind,
            artifacts: p.artifacts.map(
              (a: { artifact: unknown }) => a.artifact,
            ),
          }
        : {
            kind: r.kind,
            chunks: Math.ceil(s.bytes / (3 * 1024 * 1024)),
            bytes: s.bytes,
            sha256: validateFourServer(p).speaking!.sha256,
            format: validateFourServer(p).speaking!.format,
          },
      request.signal,
    );
    request.signal.throwIfAborted();
    await db.runTransaction(async (t) => {
      await writableAccount(t, db, uid);
      const [attempt, live] = await Promise.all([
        t.get(attemptRef(db, uid, s.attemptId)),
        t.get(sessionRef(db, uid, s.id)),
      ]);
      const current = candidate(attempt.data(), uid);
      if (
        current.revision !== s.revision ||
        digest(current) !== s.digest ||
        live.data()?.state !== "verifying" ||
        s.expires <= Date.now()
      )
        throw new AccountError(409, "attempt-changed");
      t.set(proofRef(db, uid, r.id), {
        ownerUid: uid,
        attemptId: r.id,
        revision: r.revision,
        digest: digest(r),
        policyVersion: POLICY_VERSION,
        verifierVersion: VERIFIER_VERSION,
        kind: r.kind,
        passed: true,
        verifiedAt: new Date().toISOString(),
      });
    });
    failed = false;
    return { verified: true, reused: false };
  } finally {
    request.signal.removeEventListener("abort", onAbort);
    if (acquired) await cleanup(db, uid, s, failed);
  }
}
export async function verificationAction(request: Request, body: unknown) {
  const { uid, db } = await accountOwner(request),
    input = inputSchema.parse(body);
  if (input.action !== "start") {
    const doc = await sessionRef(db, uid, input.sessionId).get();
    if (!doc.exists) throw new AccountError(404, "missing");
    const s = sessionSchema.parse(doc.data());
    if (s.ownerUid !== uid) throw new AccountError(403, "forbidden");
    if (input.action === "cancel") {
      await cleanup(db, uid, s);
      return { cancelled: true };
    }
    // A concurrent/replayed finalize must not tear down the legitimate request.
    if (s.state !== "ready") throw new AccountError(409, "verification-busy");
    return finish(db, uid, s, request);
  }
  const now = Date.now(),
    id = randomUUID(),
    name = "burhan-verify-" + id;
  const reservation = await db.runTransaction(async (t) => {
    await writableAccount(t, db, uid);
    const [attempt, proof, q, a] = await Promise.all([
      t.get(attemptRef(db, uid, input.attemptId)),
      t.get(proofRef(db, uid, input.attemptId)),
      t.get(quotaRef(db)),
      t.get(accountQuota(db, uid)),
    ]);
    const r = candidate(attempt.data(), uid);
    if (validReceipt(proof.data(), r)) return { reused: true as const, r };
    if (r.kind === "english-four-skills" && input.consent !== true)
      throw new AccountError(400, "audio-consent-required");
    const global = counter(q.data(), now),
      account = counter(a.data(), now),
      leases = ((q.data()?.leases ?? []) as Lease[]).filter(
        (l) => l.until > now,
      );
    if (
      q.data()?.paused === true ||
      Number(q.data()?.providerPauseUntil ?? 0) > now ||
      global.today >= QUOTA.platformDay ||
      global.month >= QUOTA.platformMonth ||
      account.today >= QUOTA.accountDay ||
      account.month >= QUOTA.accountMonth
    )
      throw new AccountError(429, "verification-quota-paused");
    if (leases.length >= QUOTA.concurrent || Number(a.data()?.until ?? 0) > now)
      throw new AccountError(429, "verification-busy");
    const s: Session = {
      id,
      ownerUid: uid,
      attemptId: r.id,
      revision: r.revision,
      digest: digest(r),
      name,
      expires: now + SESSION_MS,
      next: 0,
      bytes:
        r.kind === "english-four-skills"
          ? validateFourServer(JSON.parse(r.payloadJson)).speaking!.bytes
          : 0,
      state: "ready",
      lock: null,
    };
    t.set(
      quotaRef(db),
      {
        ...global,
        today: global.today + 1,
        month: global.month + 1,
        leases: [...leases, { name, owner: uid, until: s.expires + 60_000 }],
      },
      { merge: true },
    );
    t.set(accountQuota(db, uid), {
      ...account,
      today: account.today + 1,
      month: account.month + 1,
      active: name,
      until: s.expires + 60_000,
    });
    t.create(sessionRef(db, uid, id), s);
    return { reused: false as const, r, s };
  });
  if (reservation.reused) return { verified: true, reused: true };
  const { r, s } = reservation;
  try {
    request.signal.throwIfAborted();
    await createVerifier(name, db);
    request.signal.throwIfAborted();
    if (r.kind === "web") return await finish(db, uid, s, request);
    return {
      verified: false,
      sessionId: id,
      expiresAt: new Date(s.expires).toISOString(),
      recording: validateFourServer(JSON.parse(r.payloadJson)).speaking,
    };
  } catch (error) {
    await cleanup(db, uid, s);
    if (error instanceof ProviderLimitError)
      await quotaRef(db).set(
        { providerPauseUntil: Date.now() + 15 * 60_000 },
        { merge: true },
      );
    if (error instanceof AccountError) throw error;
    // Provider quota/outages fail closed, never trigger a plan upgrade or retry loop.
    throw new AccountError(503, "verification-paused");
  }
}
export async function uploadChunk(request: Request) {
  const { uid, db } = await accountOwner(request),
    params = new URL(request.url).searchParams;
  const id = z.uuid().parse(params.get("sessionId")),
    index = z.coerce.number().int().min(0).max(3).parse(params.get("index"));
  if (request.headers.get("content-type") !== "application/octet-stream")
    throw new AccountError(400, "invalid-chunk");
  const lock = randomUUID();
  const s = await db.runTransaction(async (t) => {
    await writableAccount(t, db, uid);
    const doc = await t.get(sessionRef(db, uid, id));
    if (!doc.exists) throw new AccountError(404, "missing");
    const s = sessionSchema.parse(doc.data());
    if (
      s.ownerUid !== uid ||
      s.expires <= Date.now() ||
      s.state !== "ready" ||
      s.next !== index
    )
      throw new AccountError(409, "invalid-chunk-order-or-expired");
    expectedChunk(s.bytes, index);
    t.update(doc.ref, { state: "writing", lock });
    return s;
  });
  let success = false;
  const onAbort = () => {
    void stopVerifier(s.name);
  };
  request.signal.addEventListener("abort", onAbort, { once: true });
  try {
    const size = expectedChunk(s.bytes, index),
      reader = request.body?.getReader();
    if (!reader) throw new AccountError(400, "invalid-chunk");
    const parts: Uint8Array[] = [];
    let bytes = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.length;
      if (bytes > size) {
        await reader.cancel();
        throw new AccountError(413, "too-large");
      }
      parts.push(part.value);
    }
    if (bytes !== size) throw new AccountError(400, "invalid-chunk-size");
    request.signal.throwIfAborted();
    const data = Buffer.concat(parts),
      sandbox = await getVerifier(s.name);
    await sandbox.writeFiles(
      [{ path: `/vercel/verification/part-${index}`, content: data }],
      { signal: request.signal },
    );
    await db.runTransaction(async (t) => {
      await writableAccount(t, db, uid);
      const doc = await t.get(sessionRef(db, uid, id));
      if (doc.data()?.lock !== lock || s.expires <= Date.now())
        throw new AccountError(409, "verification-expired");
      t.update(doc.ref, { next: index + 1, state: "ready", lock: null });
    });
    success = true;
    return { next: index + 1 };
  } finally {
    request.signal.removeEventListener("abort", onAbort);
    if (!success) await cleanup(db, uid, s);
  }
}
