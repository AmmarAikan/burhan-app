import { test } from "node:test";
import assert from "node:assert/strict";
import {
  POST as save,
  GET as list,
} from "../../src/app/api/account/attempts/route";
import { GET as get } from "../../src/app/api/account/attempts/[id]/route";
import { PATCH as preference } from "../../src/app/api/account/profile/route";
import { cloudReport } from "../../src/lib/cloud/codec";
import { completedUiux } from "../uiux-fixture";
import { completedFour } from "../english-four-fixture";
async function identity() {
  assert.equal(process.env.FIREBASE_PROJECT_ID, "demo-burhan");
  assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9099");
  const r = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-emulator-key",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: `uiux-${crypto.randomUUID()}@example.test`,
        password: "Emulator-only-pass1!",
        returnSecureToken: true,
      }),
    },
  );
  assert.equal(r.status, 200);
  return (await r.json()) as { idToken: string; localId: string };
}
function req(path: string, token: string, body?: unknown, method = "POST") {
  return new Request("http://localhost/api/account/" + path, {
    method: body === undefined ? "GET" : method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
test("UI/UX Emulator API: exact design round trip, report reconstruction, UID isolation and forged record rejection", async () => {
  const a = await identity(),
    b = await identity(),
    payload = completedUiux(crypto.randomUUID());
  const body = { id: payload.id, kind: "uiux", expectedRevision: 0, payload };
  const context = { params: Promise.resolve({ id: payload.id }) };
  const saved = await save(req("attempts", a.idToken, body));
  assert.equal(saved.status, 200);
  const record = (await saved.json()).record;
  assert.equal(record.state, "complete");
  assert.equal(record.ownerUid, a.localId);
  const restored = await get(req("attempts/" + payload.id, a.idToken), context);
  assert.equal(restored.status, 200);
  assert.deepEqual(
    JSON.parse((await restored.json()).record.payloadJson),
    payload,
  );
  const report = cloudReport(record) as {
    report: { designs: unknown[]; reportChecks: { reconstructable: boolean } };
  };
  assert.equal(report.report.designs.length, 2);
  assert.equal(report.report.reportChecks.reconstructable, true);
  assert.equal(
    (
      await preference(
        req(
          "profile",
          b.idToken,
          { preference: "company-representative" },
          "PATCH",
        ),
      )
    ).status,
    200,
  );
  assert.equal(
    (await get(req("attempts/" + payload.id, b.idToken), context)).status,
    404,
  );
  assert.equal(
    (await (await list(req("attempts", b.idToken))).json()).items.length,
    0,
  );
  assert.equal(
    (await save(req("attempts", b.idToken, { ...body, ownerUid: a.localId })))
      .status,
    400,
  );
  assert.equal(
    (await save(req("attempts", b.idToken, { ...body, expectedRevision: 1 })))
      .status,
    409,
  );
  const forged = structuredClone(payload);
  forged.artifacts[0].checks[0].passed = false;
  const dangling = structuredClone(payload);
  const nodes = JSON.parse(dangling.artifacts[0].artifact.files.flow);
  nodes[0].next = "missing";
  dangling.artifacts[0].artifact.files.flow = JSON.stringify(nodes);
  for (const invalid of [
    forged,
    dangling,
    { ...payload, taskVersion: 99 },
    {
      ...payload,
      draft: {
        ...payload.draft,
        files: { ...payload.draft.files, wireframe: '[{"type":"iframe"}]' },
      },
    },
    { ...payload, extra: "x".repeat(180001) },
  ])
    assert.equal(
      (
        await save(
          req("attempts", a.idToken, {
            ...body,
            payload: invalid,
            expectedRevision: 1,
          }),
        )
      ).status,
      400,
    );
  const after = (
    await (await get(req("attempts/" + payload.id, a.idToken), context)).json()
  ).record;
  assert.equal(after.revision, 1);
  assert.deepEqual(JSON.parse(after.payloadJson), payload);
  const old = completedFour(crypto.randomUUID());
  assert.equal(
    (
      await save(
        req("attempts", a.idToken, {
          id: old.id,
          kind: "english-four-skills",
          payload: old,
          expectedRevision: 0,
        }),
      )
    ).status,
    200,
  );
  const legacy = await get(req("attempts/" + old.id, a.idToken), {
    params: Promise.resolve({ id: old.id }),
  });
  assert.deepEqual(JSON.parse((await legacy.json()).record.payloadJson), old);
});
