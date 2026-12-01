import { test } from "node:test";
import assert from "node:assert/strict";
import { POST as save, GET as list } from "../../src/app/api/account/attempts/route";
import { GET as get } from "../../src/app/api/account/attempts/[id]/route";
import { PATCH as preference } from "../../src/app/api/account/profile/route";
import { cloudReport } from "../../src/lib/cloud/codec";
import { completedFour } from "../english-four-fixture";
import { createAssessment } from "../../src/lib/assessment/attempt";
import { englishTask, emptyEmail } from "../../src/lib/english-task/task";

async function identity() {
  assert.equal(process.env.FIREBASE_PROJECT_ID, "demo-burhan");
  assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9099");
  const r = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-emulator-key", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: `four-${crypto.randomUUID()}@example.test`, password: "Emulator-only-pass1!", returnSecureToken: true }),
  });
  assert.equal(r.status, 200);
  const data = await r.json();
  assert.ok(data.idToken);
  return data as { idToken: string; localId: string };
}
function req(path: string, token: string, body?: unknown, method = "POST") {
  return new Request("http://localhost/api/account/" + path, {
    method: body === undefined ? "GET" : method,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
test("four-skills Emulator: text/report round trip, UID isolation, strict audio-free payload and legacy restore", async () => {
  const a = await identity(), b = await identity(), payload = completedFour(crypto.randomUUID());
  const body = { id: payload.id, kind: "english-four-skills", expectedRevision: 0, payload };
  const context = { params: Promise.resolve({ id: payload.id }) };
  const saved = await save(req("attempts", a.idToken, body));
  assert.equal(saved.status, 200);
  const record = (await saved.json()).record;
  assert.equal(record.ownerUid, a.localId);
  assert.equal(record.state, "complete");
  const restored = await get(req("attempts/" + payload.id, a.idToken), context);
  assert.equal(restored.status, 200);
  assert.deepEqual(JSON.parse((await restored.json()).record.payloadJson), payload);
  const report = cloudReport(record) as { report: { writing: { artifacts: unknown[] }; speaking: unknown; complete: boolean } };
  assert.equal(report.report.complete, true);
  assert.equal(report.report.writing.artifacts.length, 2);
  assert.deepEqual(report.report.speaking, payload.speaking);
  assert.doesNotMatch(JSON.stringify(report), /data:audio|blob:|audioBase64|publicUrl|audioUrl/);
  assert.equal((await preference(req("profile", b.idToken, { preference: "company-representative" }, "PATCH"))).status, 200);
  assert.equal((await get(req("attempts/" + payload.id, b.idToken), context)).status, 404);
  assert.equal((await (await list(req("attempts", b.idToken))).json()).items.length, 0);
  assert.equal((await save(req("attempts", b.idToken, { ...body, ownerUid: a.localId }))).status, 400);
  // A structurally consistent forged listening score must still fail server key validation.
  const forged = structuredClone(payload);
  forged.listening!.answers.date = "December 3";
  forged.listeningDraft.date = "December 3";
  for (const invalid of [
    forged,
    { ...payload, speaking: { ...payload.speaking, audioBase64: "Zg==" } },
    { ...payload, speaking: { ...payload.speaking, publicUrl: "https://example.test/voice.mp3" } },
    { ...payload, oversized: "x".repeat(180001) },
  ]) assert.equal((await save(req("attempts", a.idToken, { ...body, payload: invalid, expectedRevision: 1 }))).status, 400);
  const after = (await (await get(req("attempts/" + payload.id, a.idToken), context)).json()).record;
  assert.equal(after.revision, 1);
  assert.deepEqual(JSON.parse(after.payloadJson), payload);
  const legacy = createAssessment(englishTask, emptyEmail, crypto.randomUUID(), new Date().toISOString());
  assert.equal((await save(req("attempts", a.idToken, { id: legacy.id, kind: "english", payload: legacy, expectedRevision: 0 }))).status, 200);
  const old = await get(req("attempts/" + legacy.id, a.idToken), { params: Promise.resolve({ id: legacy.id }) });
  assert.deepEqual(JSON.parse((await old.json()).record.payloadJson), legacy);
});
