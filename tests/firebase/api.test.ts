import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GET as list,
  POST as save,
} from "../../src/app/api/account/attempts/route";
import {
  GET as get,
  DELETE as remove,
} from "../../src/app/api/account/attempts/[id]/route";
import {
  GET as profile,
  PATCH as preference,
} from "../../src/app/api/account/profile/route";
import { createAssessment } from "../../src/lib/assessment/attempt";
import { emptyData, dataTask } from "../../src/lib/data-task/task";
import { cloudReport } from "../../src/lib/cloud/codec";
import { socCompleted } from "../soc-fixtures";
const base = "http://localhost/api/account/",
  id = "44444444-4444-4444-8444-444444444444";
async function login(name: string) {
  const response = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-emulator-key",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: name + "-" + crypto.randomUUID() + "@example.test",
        password: "Emulator-only-pass1!",
        returnSecureToken: true,
      }),
    },
  );
  const data = await response.json();
  assert.ok(data.idToken);
  return data as { idToken: string; localId: string };
}
function req(path: string, token?: string, method = "GET", body?: unknown) {
  return new Request(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
const context = { params: Promise.resolve({ id }) };
test("SOC real emulator API: save/report/restore, other UID isolation and invalid payload rejection", async () => {
  const a = await login("soc-owner"),
    b = await login("soc-other");
  const payload = socCompleted(),
    context = { params: Promise.resolve({ id: payload.id }) };
  const body = { id: payload.id, kind: "soc", payload, expectedRevision: 0 };
  const result = await save(req("attempts", a.idToken, "POST", body));
  assert.equal(result.status, 200);
  const first = (await result.json()).record;
  assert.equal(first.ownerUid, a.localId);
  assert.equal(first.state, "complete");
  const restored = await get(req("attempts/" + payload.id, a.idToken), context);
  assert.deepEqual(
    JSON.parse((await restored.json()).record.payloadJson),
    payload,
  );
  assert.equal(
    (cloudReport(first) as { report: { complete: boolean } }).report.complete,
    true,
  );
  assert.equal(
    (await get(req("attempts/" + payload.id, b.idToken), context)).status,
    404,
  );
  const listB = await (await list(req("attempts", b.idToken))).json();
  assert.equal(listB.items.length, 0);
  // Same id in another UID's namespace must never overwrite the owner's record.
  assert.equal(
    (
      await save(
        req("attempts", b.idToken, "POST", { ...body, expectedRevision: 1 }),
      )
    ).status,
    409,
  );
  assert.equal(
    (
      await save(
        req("attempts", a.idToken, "POST", { ...body, ownerUid: b.localId }),
      )
    ).status,
    400,
  );
  const invalid = structuredClone(payload);
  invalid.artifacts[0].artifact.files.evidence = "NEW-003";
  assert.equal(
    (
      await save(
        req("attempts", a.idToken, "POST", {
          ...body,
          payload: invalid,
          expectedRevision: 1,
        }),
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await save(
        req("attempts", a.idToken, "POST", {
          ...body,
          payload: { ...payload, extra: "x".repeat(180001) },
        }),
      )
    ).status,
    400,
  );
  const unchanged = (
    await (await save(req("attempts", a.idToken, "POST", body))).json()
  ).record;
  assert.equal(unchanged.revision, 1);
  assert.deepEqual(JSON.parse(unchanged.payloadJson), payload);
});
test("API + real Auth/Firestore emulators: owner isolation, restore, conflict, protected schema, deletion", async () => {
  const a = await login("alice"),
    b = await login("bob"),
    at = new Date().toISOString();
  const payload = createAssessment(dataTask, emptyData, id, at);
  const body = { id, kind: "data", payload, expectedRevision: 0 };
  assert.equal((await list(req("attempts"))).status, 401);
  assert.equal((await list(req("attempts", "forged-token"))).status, 401);
  const p = await (await profile(req("profile", a.idToken))).json();
  assert.equal(p.uid, a.localId);
  const p2 = await preference(
    req("profile", a.idToken, "PATCH", {
      preference: "company-representative",
    }),
  );
  assert.equal(p2.status, 200);
  assert.equal(
    (
      await preference(
        req("profile", a.idToken, "PATCH", {
          preference: "company-representative",
          role: "admin",
        }),
      )
    ).status,
    400,
  );
  const saved = await save(req("attempts", a.idToken, "POST", body));
  assert.equal(saved.status, 200);
  const first = (await saved.json()).record;
  assert.equal(first.revision, 1);
  assert.equal(first.ownerUid, a.localId);
  assert.deepEqual(JSON.parse(first.payloadJson), payload);
  assert.equal(
    (await get(req("attempts/" + id, b.idToken), context)).status,
    404,
  );
  assert.equal(
    (
      await remove(
        req("attempts/" + id, b.idToken, "DELETE", { revision: 1 }),
        context,
      )
    ).status,
    404,
  );
  const bList = await (await list(req("attempts", b.idToken))).json();
  assert.equal(bList.items.length, 0);
  const repeat = await (
    await save(req("attempts", a.idToken, "POST", body))
  ).json();
  assert.equal(repeat.unchanged, true);
  assert.equal(repeat.record.revision, 1);
  const changed = {
    ...payload,
    rationale: "تعديل مسودة التحليل للاختبار مع الاحتفاظ بالنسخة الأولى.",
  };
  assert.equal(
    (
      await save(
        req("attempts", a.idToken, "POST", { ...body, payload: changed }),
      )
    ).status,
    409,
  );
  const updated = await (
    await save(
      req("attempts", a.idToken, "POST", {
        ...body,
        payload: changed,
        expectedRevision: 1,
      }),
    )
  ).json();
  assert.equal(updated.record.revision, 2);
  const restored = await (
    await get(req("attempts/" + id, a.idToken), context)
  ).json();
  assert.deepEqual(JSON.parse(restored.record.payloadJson), changed);
  assert.ok(cloudReport(restored.record));
  assert.equal(
    (
      await save(
        req("attempts", a.idToken, "POST", { ...body, ownerUid: b.localId }),
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await save(
        req("attempts", a.idToken, "POST", {
          ...body,
          payload: { ...payload, taskVersion: 999 },
        }),
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await save(
        req("attempts", a.idToken, "POST", {
          ...body,
          payload: { large: "x".repeat(190000) },
        }),
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await remove(
        req("attempts/" + id, a.idToken, "DELETE", { revision: 1 }),
        context,
      )
    ).status,
    409,
  );
  assert.equal(
    (
      await remove(
        req("attempts/" + id, a.idToken, "DELETE", { revision: 2 }),
        context,
      )
    ).status,
    200,
  );
  assert.equal(
    (await get(req("attempts/" + id, a.idToken), context)).status,
    404,
  );
});
