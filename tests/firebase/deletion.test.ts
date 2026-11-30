import { test, mock } from "node:test";
import assert from "node:assert/strict";
import {
  GET as status,
  DELETE as remove,
} from "../../src/app/api/account/deletion/route";
import {
  GET as profile,
  PATCH as preference,
} from "../../src/app/api/account/profile/route";
import { POST as save } from "../../src/app/api/account/attempts/route";
import { adminServices } from "../../src/lib/firebase/admin";
import { createAssessment } from "../../src/lib/assessment/attempt";
import { dataTask, emptyData } from "../../src/lib/data-task/task";

const confirmation = "حذف حسابي نهائيًا";
function req(
  token?: string,
  body: unknown = { confirmation },
  method = "DELETE",
  path = "deletion",
) {
  return new Request("http://localhost/api/account/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    ...(method === "GET" ? {} : { body: JSON.stringify(body) }),
  });
}
async function identity() {
  const response = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-emulator-key",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: crypto.randomUUID() + "@example.test",
        password: "Emulator-only-pass1!",
        returnSecureToken: true,
      }),
    },
  );
  const { idToken: token, localId: uid } = await response.json();
  assert.ok(token);
  assert.ok(uid);
  await profile(req(token, undefined, "GET", "profile"));
  return { token: token as string, uid: uid as string };
}
async function seed(uid: string, size: number, payloadBytes = 24) {
  const { db } = adminServices();
  const batch = db.batch();
  for (let i = 0; i < size; i++)
    batch.set(db.doc(`users/${uid}/attempts/attempt-${i}`), {
      ownerUid: uid,
      payloadJson: "s".repeat(payloadBytes),
    });
  await batch.commit();
}
async function exists(uid: string) {
  const { db } = adminServices();
  return (await db.doc("users/" + uid).get()).exists;
}
async function count(uid: string) {
  return (
    await adminServices()
      .db.collection("users/" + uid + "/attempts")
      .get()
  ).size;
}

test("account deletion: missing/forged auth, absent confirmation and target UID injection are rejected", async () => {
  const a = await identity(),
    b = await identity();
  await seed(a.uid, 1);
  await seed(b.uid, 1);
  assert.equal((await remove(req())).status, 401);
  assert.equal((await remove(req("forged"))).status, 401);
  for (const body of [
    {},
    { confirmation: false },
    { confirmation: "delete" },
    { confirmation, uid: b.uid },
    { confirmation, ownerUid: b.uid },
  ])
    assert.equal((await remove(req(a.token, body))).status, 400);
  assert.equal(await exists(a.uid), true);
  assert.equal(await count(a.uid), 1);
  assert.equal(await exists(b.uid), true);
  assert.equal(await count(b.uid), 1);
  assert.ok(await adminServices().auth.getUser(b.uid));
});

test("account deletion: an otherwise valid token with auth_time older than five minutes is rejected", async () => {
  const a = await identity();
  const originalNow = new Date().getTime();
  const clock = mock.method(Date, "now", () => originalNow + 301_000);
  try {
    const response = await remove(req(a.token));
    assert.equal(response.status, 401);
    assert.equal((await response.json()).error, "reauthentication-required");
  } finally {
    clock.mock.restore();
  }
  assert.equal(await exists(a.uid), true);
  assert.equal(
    (
      await adminServices()
        .db.doc("accountDeletions/" + a.uid)
        .get()
    ).exists,
    false,
  );
});

test("account deletion: batches, durable freeze, resume and complete erasure only affect token owner", async () => {
  const a = await identity(),
    b = await identity();
  await seed(a.uid, 25, 180_000);
  await seed(b.uid, 1);
  const first = await remove(req(a.token));
  assert.equal(first.status, 200);
  assert.equal((await first.json()).status, "pending");
  assert.equal(await count(a.uid), 5);
  assert.equal(await exists(a.uid), true);
  const journal = await adminServices()
    .db.doc("accountDeletions/" + a.uid)
    .get();
  assert.deepEqual(Object.keys(journal.data()!).sort(), ["phase", "startedAt"]);
  assert.equal(
    (await (await status(req(a.token, undefined, "GET"))).json()).status,
    "pending",
  );
  assert.equal(
    (await profile(req(a.token, undefined, "GET", "profile"))).status,
    409,
  );
  assert.equal(
    (
      await preference(
        req(a.token, { preference: "learner" }, "PATCH", "profile"),
      )
    ).status,
    409,
  );
  const id = crypto.randomUUID();
  const write = await save(
    req(
      a.token,
      {
        id,
        kind: "data",
        payload: createAssessment(
          dataTask,
          emptyData,
          id,
          new Date().toISOString(),
        ),
        expectedRevision: 0,
      },
      "POST",
      "attempts",
    ),
  );
  assert.equal(write.status, 409);
  assert.equal((await (await remove(req(a.token))).json()).status, "deleted");
  assert.equal(await exists(a.uid), false);
  assert.equal(await count(a.uid), 0);
  assert.equal(
    (
      await adminServices()
        .db.doc("accountDeletions/" + a.uid)
        .get()
    ).exists,
    false,
  );
  await assert.rejects(adminServices().auth.getUser(a.uid), {
    code: "auth/user-not-found",
  });
  assert.equal(
    (await profile(req(a.token, undefined, "GET", "profile"))).status,
    401,
  );
  // Lost successful response is safe to acknowledge without recreating anything.
  assert.equal((await (await remove(req(a.token))).json()).status, "deleted");
  assert.equal(await exists(b.uid), true);
  assert.equal(await count(b.uid), 1);
  assert.ok(await adminServices().auth.getUser(b.uid));
});

test("account deletion: Firestore batch failure keeps identity and fence, then resumes", async () => {
  const a = await identity();
  await seed(a.uid, 2);
  const { db } = adminServices(),
    original = db.runTransaction.bind(db);
  let calls = 0;
  const fault = mock.method(
    db,
    "runTransaction",
    async (...args: Parameters<typeof db.runTransaction>) => {
      if (++calls === 2) throw new Error("injected Firestore outage");
      return original(...args);
    },
  );
  try {
    assert.equal((await remove(req(a.token))).status, 503);
  } finally {
    fault.mock.restore();
  }
  assert.equal(await count(a.uid), 2);
  assert.ok(await adminServices().auth.getUser(a.uid));
  assert.equal(
    (await profile(req(a.token, undefined, "GET", "profile"))).status,
    409,
  );
  assert.equal((await (await remove(req(a.token))).json()).status, "deleted");
});

test("account deletion: Auth failure preserves auth-stage journal and retries without profile resurrection", async () => {
  const a = await identity();
  await seed(a.uid, 1);
  const { auth, db } = adminServices();
  const fault = mock.method(auth, "deleteUser", async () => {
    throw new Error("injected Auth outage");
  });
  try {
    const response = await remove(req(a.token));
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error, "deletion-retry");
  } finally {
    fault.mock.restore();
  }
  assert.equal(await exists(a.uid), false);
  assert.equal(await count(a.uid), 0);
  assert.equal(
    (await db.doc("accountDeletions/" + a.uid).get()).get("phase"),
    "auth",
  );
  assert.ok(await auth.getUser(a.uid));
  assert.equal(
    (await profile(req(a.token, undefined, "GET", "profile"))).status,
    409,
  );
  assert.equal((await (await remove(req(a.token))).json()).status, "deleted");
});

test("account deletion: cleanup failure after Auth deletion can be recovered with the same signed token", async () => {
  const a = await identity();
  const { db } = adminServices();
  const ref = db.doc("accountDeletions/" + a.uid);
  const prototype = Object.getPrototypeOf(ref),
    original = prototype.delete;
  const fault = mock.method(
    prototype,
    "delete",
    async function (this: typeof ref, ...args: unknown[]) {
      if (this.path === ref.path) throw new Error("injected cleanup outage");
      return original.apply(this, args);
    },
  );
  try {
    assert.equal((await remove(req(a.token))).status, 503);
  } finally {
    fault.mock.restore();
  }
  await assert.rejects(adminServices().auth.getUser(a.uid), {
    code: "auth/user-not-found",
  });
  assert.equal((await ref.get()).get("phase"), "auth");
  assert.equal((await (await remove(req(a.token))).json()).status, "deleted");
  assert.equal((await ref.get()).exists, false);
});

test("account deletion: concurrent final requests remain idempotent and cannot recreate data", async () => {
  const a = await identity();
  await seed(a.uid, 1);
  const responses = await Promise.all([
    remove(req(a.token)),
    remove(req(a.token)),
  ]);
  assert.ok(responses.every((r) => [200, 503].includes(r.status)));
  assert.equal((await (await remove(req(a.token))).json()).status, "deleted");
  assert.equal(await exists(a.uid), false);
  assert.equal(await count(a.uid), 0);
});

test("account deletion: disabled users and revoked tokens cannot use the cleanup fallback", async () => {
  const disabled = await identity(),
    revoked = await identity();
  const { auth } = adminServices();
  await auth.updateUser(disabled.uid, { disabled: true });
  assert.equal((await remove(req(disabled.token))).status, 401);
  await new Promise((resolve) => setTimeout(resolve, 1100));
  await auth.revokeRefreshTokens(revoked.uid);
  assert.equal((await remove(req(revoked.token))).status, 401);
  assert.equal(await exists(disabled.uid), true);
  assert.equal(await exists(revoked.uid), true);
});

test("account deletion: racing profile/save requests never resurrect data after completion", async () => {
  const a = await identity(),
    id = crypto.randomUUID();
  await Promise.all([
    profile(req(a.token, undefined, "GET", "profile")),
    save(
      req(
        a.token,
        {
          id,
          kind: "data",
          payload: createAssessment(
            dataTask,
            emptyData,
            id,
            new Date().toISOString(),
          ),
          expectedRevision: 0,
        },
        "POST",
        "attempts",
      ),
    ),
    remove(req(a.token)),
  ]);
  assert.equal((await (await remove(req(a.token))).json()).status, "deleted");
  assert.equal(await exists(a.uid), false);
  assert.equal(await count(a.uid), 0);
});
