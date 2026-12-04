import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { AccountError, accountOwner } from "../firebase/admin";
import { writableAccount, deletionRef } from "../cloud/deletion";
import { profileSchema, recordSchema } from "../cloud/codec";
import {
  certificateNameSchema,
  certificateRecordSchema,
  type CertificateRecord,
} from "./model";
import { curriculum, POLICY_VERSION, type Eligibility } from "./policy";
import { verifyCompletion } from "./eligibility";
import { proofRef } from "./verification/model";
const issueSchema = z
  .object({ trackId: z.string().max(60), attemptId: recordSchema.shape.id })
  .strict();
const key = (trackId: string, version: number) => `${trackId}-v${version}`;
const view = ({ ownerUid: _, ...record }: CertificateRecord) => {
  void _;
  return record;
};
function readCertificate(raw: unknown, uid: string) {
  const r = certificateRecordSchema.parse(raw);
  if (r.ownerUid !== uid) throw new AccountError(403, "forbidden");
  return r;
}
export async function listCertificates(request: Request) {
  const { uid, db } = await accountOwner(request),
    params = new URL(request.url).searchParams;
  if ((await deletionRef(db, uid).get()).exists)
    throw new AccountError(409, "account-deleting");
  if (params.has("id")) {
    const id = z.uuid().parse(params.get("id"));
    const found = await db
      .collection(`users/${uid}/certificates`)
      .where("id", "==", id)
      .limit(1)
      .get();
    if (found.empty) throw new AccountError(404, "missing");
    return { certificate: view(readCertificate(found.docs[0].data(), uid)) };
  }
  const attemptId = params.get("attemptId");
  if (attemptId) recordSchema.shape.id.parse(attemptId);
  const [certs, attempts] = await Promise.all([
    db.collection(`users/${uid}/certificates`).get(),
    attemptId
      ? db.doc(`users/${uid}/attempts/${attemptId}`).get()
      : db
          .collection(`users/${uid}/attempts`)
          .orderBy("updatedAt", "desc")
          .limit(100)
          .get(),
  ]);
  const items = certs.docs.map((d) => view(readCertificate(d.data(), uid)));
  const candidates =
    "docs" in attempts
      ? attempts.docs.map((d) => d.data())
      : attempts.exists
        ? [attempts.data()]
        : [];
  const proofIds = candidates.flatMap(r=>r && (r.kind === "web" || r.kind === "english-four-skills") ? [r.id as string]:[]);
  const proofs = proofIds.length
    ? await db.getAll(...proofIds.map((id) => proofRef(db, uid, id)))
    : [];
  const eligibility: Eligibility[] = curriculum.map((p) => {
    const base = { trackId: p.trackId, trackName: p.name, href: p.href };
    if (
      items.some(
        (c) => c.trackId === p.trackId && c.trackVersion === p.trackVersion,
      )
    )
      return { ...base, status: "issued", reason: "صدرت شهادة إتمام المسار." };
    if (p.blocked) return { ...base, status: "blocked", reason: p.blocked };
    let missingReason =
      "يلزم حفظ محاولة المهمة الأساسية في الحساب بموافقتك. يمكن فتح تقرير محاولة أقدم للتحقق منها مباشرة.";
    let pending: Eligibility | undefined;
    for (const raw of candidates) {
      if (!raw || raw.kind !== p.kind) continue;
      try {
        const r = verifyCompletion(
          raw,
          uid,
          p,
          Date.now(),
          proofs.find((d) => d.id === raw.id)?.data(),
        );
        return {
          ...base,
          status: "eligible",
          reason:
            "تهانينا! لقد استوفيت شروط إتمام المسار وأصبحت مؤهلًا للحصول على شهادة بُرهان.",
          attemptId: r.id,
        };
      } catch (error) {
        const code = error instanceof Error ? error.message : "";
        if (code === "server-proof-required") {
          pending ??= {
            ...base,
            status: "verification",
            reason:
              p.kind === "web"
                ? "المحاولة مكتملة؛ يلزم التحقق المعزول من التخطيط قبل الإصدار."
                : "المحاولة مكتملة؛ يلزم التحقق المؤقت من ملف التسجيل الأصلي بموافقتك قبل الإصدار.",
            attemptId: raw.id,
          };
          continue;
        }
        missingReason =
          code === "failed-checks"
            ? "لم تجتز جميع الفحوص المطلوبة. راجع الفحوص الراسبة في التقرير وأكمل المتطلبات قبل إعادة الحفظ."
            : code === "incomplete"
              ? "لم تكتمل مراحل التسليم. أكمل النسختين والمستجد والتقرير، ثم احفظ المحاولة في حسابك."
              : "تعذّر التحقق من أدلة المحاولة أو إصدار المهمة وتسلسلها. افتح التقرير لمراجعة البيانات؛ لا يُطلب إعادة الاختبار إذا كانت لديك محاولة أخرى صالحة.";
        /* One malformed/ineligible attempt never hides another valid one. */
      }
    }
    return (
      pending ?? {
        ...base,
        status: "missing",
        reason: missingReason,
      }
    );
  });
  return {
    items,
    eligibility,
    policyVersion: POLICY_VERSION,
    historyWindow: 100,
  };
}
export async function issueCertificate(request: Request, body: unknown) {
  const { uid, db } = await accountOwner(request),
    input = issueSchema.parse(body),
    p = curriculum.find((t) => t.trackId === input.trackId);
  if (!p) throw new AccountError(400, "unknown-track");
  const ref = db.doc(
    `users/${uid}/certificates/${key(p.trackId, p.trackVersion)}`,
  );
  return db.runTransaction(async (t) => {
    await writableAccount(t, db, uid);
    const existing = await t.get(ref);
    if (existing.exists)
      return {
        certificate: view(readCertificate(existing.data(), uid)),
        unchanged: true,
      };
    if (p.blocked) throw new AccountError(409, "server-proof-required");
    const [attempt, profile, proof] = await Promise.all([
      t.get(db.doc(`users/${uid}/attempts/${input.attemptId}`)),
      t.get(db.doc(`users/${uid}`)),
      t.get(proofRef(db, uid, input.attemptId)),
    ]);
    if (!attempt.exists) throw new AccountError(409, "saved-attempt-required");
    let r;
    try {
      r = verifyCompletion(attempt.data(), uid, p, Date.now(), proof.data());
    } catch {
      throw new AccountError(409, "completion-requirements-not-met");
    }
    const prof = profileSchema.parse(profile.data());
    if (prof.uid !== uid) throw new AccountError(403, "forbidden");
    const name = certificateNameSchema.safeParse(prof.displayName);
    if (!name.success) throw new AccountError(409, "profile-name-required");
    const record = certificateRecordSchema.parse({
      schemaVersion: 1,
      id: randomUUID(),
      ownerUid: uid,
      displayNameSnapshot: name.data,
      trackNameSnapshot: p.name,
      trackId: p.trackId,
      trackVersion: p.trackVersion,
      scope: "track",
      requiredTaskReferences: [
        { taskId: p.taskId, taskVersion: p.taskVersion },
      ],
      completionReferences: [
        {
          attemptId: r.id,
          revision: r.revision,
          digest: createHash("sha256").update(r.payloadJson).digest("hex"),
        },
      ],
      issuedAt: new Date().toISOString(),
      policyVersion: POLICY_VERSION,
    });
    t.create(ref, record);
    return { certificate: view(record), unchanged: false };
  });
}
