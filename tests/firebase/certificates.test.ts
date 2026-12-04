import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { GET, POST } from "../../src/app/api/account/certificates/route";
import { POST as save } from "../../src/app/api/account/attempts/route";
import { GET as profile } from "../../src/app/api/account/profile/route";
import { adminServices } from "../../src/lib/firebase/admin";
import { completedData, completedMarketing } from "../certificate-fixtures";
import { completedProject } from "../project-fixture";
import { completedUiux } from "../uiux-fixture";
import { socCompleted } from "../soc-fixtures";
import { createAssessment } from "../../src/lib/assessment/attempt";
import { dataTask, emptyData } from "../../src/lib/data-task/task";
const root = "docs/validation/batch13/certificates-final";
async function login(label: string) {
  const { auth } = adminServices(),
    email = `b13-cert-${label}@example.test`;
  let user;
  try {
    user = await auth.getUserByEmail(email);
  } catch {
    user = await auth.createUser({
      email,
      password: "Emulator-only-pass1!",
      displayName: "أحمد محمد سالم",
    });
  }
  const res = await fetch(
      "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-emulator-key",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password: "Emulator-only-pass1!",
          returnSecureToken: true,
        }),
      },
    ),
    d = await res.json();
  assert.ok(d.idToken);
  return { idToken: d.idToken as string, uid: user.uid, email };
}
function req(token?: string, body?: unknown, query = "") {
  return new Request("http://localhost/api/account/certificates" + query, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
test("real issuance: five tracks, atomic repeat, private history, stable identity and unchanged historical attempts", async () => {
  assert.equal((await POST(req(undefined, {}))).status, 401);
  assert.equal((await GET(req("invalid"))).status, 401);
  const a = await login("eligible"),
    b = await login("ineligible");
  assert.equal((await profile(req(a.idToken))).status, 200);
  assert.equal((await profile(req(b.idToken))).status, 200);
  const fixtures = [
    { trackId: "data-analysis", kind: "data", payload: completedData() },
    {
      trackId: "projects",
      kind: "project",
      payload: completedProject(crypto.randomUUID()),
    },
    {
      trackId: "design",
      kind: "uiux",
      payload: completedUiux(crypto.randomUUID()),
    },
    {
      trackId: "cyber",
      kind: "soc",
      payload: socCompleted(crypto.randomUUID()),
    },
    {
      trackId: "marketing",
      kind: "marketing-adaptive",
      payload: completedMarketing(),
    },
  ];
  const { db } = adminServices();
  for (const f of fixtures) {
    const saved = await save(
      req(a.idToken, {
        id: f.payload.id,
        kind: f.kind,
        payload: f.payload,
        expectedRevision: 0,
      }),
    );
    assert.equal(saved.status, 200, await saved.text());
  }
  const before = (
    await db.collection(`users/${a.uid}/attempts`).get()
  ).docs.map((d) => d.data());
  const available = await (await GET(req(a.idToken))).json();
  assert.equal(
    available.eligibility.filter(
      (e: { status: string }) => e.status === "eligible",
    ).length,
    5,
  );
  assert.equal(
    available.eligibility.filter(
      (e: { status: string; trackId: string }) =>
        e.status === "missing" &&
        ["web-development", "professional-english"].includes(e.trackId),
    ).length,
    2,
  );
  const input = { trackId: "data-analysis", attemptId: fixtures[0].payload.id };
  const concurrent = await Promise.all(
    Array.from({ length: 8 }, () => POST(req(a.idToken, input))),
  );
  const records = [];
  for (const response of concurrent) {
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control")!, /private, no-store/);
    records.push((await response.json()).certificate);
  }
  assert.equal(new Set(records.map((c) => c.id)).size, 1);
  assert.equal(new Set(records.map((c) => c.issuedAt)).size, 1);
  assert.equal(
    (await db.collection(`users/${a.uid}/certificates`).get()).size,
    1,
  );
  assert.ok(records.every((c) => !("ownerUid" in c)));
  assert.equal(records[0].displayNameSnapshot, "أحمد محمد سالم");
  await db.doc(`users/${a.uid}`).update({ displayName: "Changed Later" });
  assert.deepEqual(
    (await (await POST(req(a.idToken, input))).json()).certificate,
    records[0],
  );
  for (const f of fixtures.slice(1)) {
    assert.equal(
      (
        await POST(
          req(a.idToken, { trackId: f.trackId, attemptId: f.payload.id }),
        )
      ).status,
      200,
    );
  }
  const history = await (await GET(req(a.idToken))).json();
  assert.equal(history.items.length, 5);
  const other = await GET(req(b.idToken, undefined, "?id=" + records[0].id));
  assert.equal(other.status, 404);
  assert.equal(
    (await (await GET(req(b.idToken, undefined, "?ownerUid=" + a.uid))).json())
      .items.length,
    0,
  );
  assert.equal((await POST(req(b.idToken, input))).status, 409);
  for (const trackId of ["web-development", "professional-english"])
    assert.equal(
      (await POST(req(b.idToken, { ...input, trackId }))).status,
      409,
    );
  assert.deepEqual(
    (await db.collection(`users/${a.uid}/attempts`).get()).docs.map((d) =>
      d.data(),
    ),
    before,
  );
  await fs.mkdir(root, { recursive: true });
  await fs.writeFile(
    root + "/emulator-issued-record.json",
    JSON.stringify(records[0], null, 2),
  );
  await fs.writeFile(
    root + "/emulator-review-accounts.json",
    JSON.stringify(
      {
        environment: "demo-burhan Auth/Firestore Emulator only",
        eligible: { email: a.email, uid: a.uid },
        ineligible: { email: b.email, uid: b.uid },
        certificateId: records[0].id,
        attemptId: fixtures[0].payload.id,
      },
      null,
      2,
    ),
  );
  const ui = await login("ui-eligible"),
    payload = completedData();
  await profile(req(ui.idToken));
  assert.equal(
    (
      await save(
        req(ui.idToken, {
          id: payload.id,
          kind: "data",
          payload,
          expectedRevision: 0,
        }),
      )
    ).status,
    200,
  );
});
test("real issuance rejects failed checks, malformed/old/unowned snapshots, forged request fields, and deletion fence", async () => {
  const a = await login("negative"),
    { db } = adminServices();
  await profile(req(a.idToken));
  const failed = completedData(undefined, true),
    incomplete = createAssessment(
      dataTask,
      emptyData,
      crypto.randomUUID(),
      "2026-12-01T00:00:00.000Z",
    );
  for (const payload of [failed, incomplete]) {
    assert.equal(
      (
        await save(
          req(a.idToken, {
            id: payload.id,
            kind: "data",
            payload,
            expectedRevision: 0,
          }),
        )
      ).status,
      200,
    );
    assert.equal(
      (
        await POST(
          req(a.idToken, { trackId: "data-analysis", attemptId: payload.id }),
        )
      ).status,
      409,
    );
  }
  const valid = completedData(),
    id = valid.id,
    ref = db.doc(`users/${a.uid}/attempts/${id}`);
  await save(
    req(a.idToken, { id, kind: "data", payload: valid, expectedRevision: 0 }),
  );
  const original = (await ref.get()).data()!;
  for (const mutate of [
    (p: typeof valid) => ({ ...p, taskVersion: 99 }),
    (p: typeof valid) => ({ ...p, attemptHistory: [] }),
  ]) {
    await ref.update({ payloadJson: JSON.stringify(mutate(valid)) });
    assert.equal(
      (await POST(req(a.idToken, { trackId: "data-analysis", attemptId: id })))
        .status,
      409,
    );
  }
  await ref.set(original);
  const fakeMarketing = completedMarketing();
  fakeMarketing.change!.data.cap = 101;
  assert.equal(
    (
      await save(
        req(a.idToken, {
          id: fakeMarketing.id,
          kind: "marketing-adaptive",
          payload: fakeMarketing,
          expectedRevision: 0,
        }),
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await POST(
        req(a.idToken, { trackId: "marketing", attemptId: fakeMarketing.id }),
      )
    ).status,
    409,
  );
  for (const extra of [
    { eligible: true },
    { progress: 100 },
    { ownerUid: "other" },
    { scope: "task" },
  ])
    assert.equal(
      (
        await POST(
          req(a.idToken, { trackId: "data-analysis", attemptId: id, ...extra }),
        )
      ).status,
      400,
    );
  await db
    .doc(`accountDeletions/${a.uid}`)
    .set({ phase: "attempts", startedAt: new Date().toISOString() });
  assert.equal(
    (await POST(req(a.idToken, { trackId: "data-analysis", attemptId: id })))
      .status,
    409,
  );
  assert.equal(
    (await db.collection(`users/${a.uid}/certificates`).get()).size,
    0,
  );
  assert.equal((await GET(req(a.idToken))).status, 409);
});
