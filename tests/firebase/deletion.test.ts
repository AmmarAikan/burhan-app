import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  GET as status,
  DELETE as remove,
} from "../../src/app/api/account/deletion/route";
import {
  GET as profile,
  PATCH as preference,
} from "../../src/app/api/account/profile/route";
import { POST as save } from "../../src/app/api/account/attempts/route";
import { DELETE as removeAttempt } from "../../src/app/api/account/attempts/[id]/route";
import { adminServices } from "../../src/lib/firebase/admin";
import {
  recoverCompletedDeletion,
  writableAccount,
} from "../../src/lib/cloud/deletion";
import {
  cloudReport,
  kinds,
  type AttemptKind,
} from "../../src/lib/cloud/codec";
import { createAssessment } from "../../src/lib/assessment/attempt";
import { emptyData, dataTask } from "../../src/lib/data-task/task";
import { starterArtifact, webTask } from "../../src/lib/web-task/task";
import { emptyEmail, englishTask } from "../../src/lib/english-task/task";
import { newAttempt } from "../../src/lib/adaptive/attempt";
import { createSession } from "../../src/lib/session";
import { completedFour } from "../english-four-fixture";
import { completedProject } from "../project-fixture";
import { completedUiux } from "../uiux-fixture";
import { socCompleted } from "../soc-fixtures";

const confirmation = "حذف حسابي نهائيًا",
  consent = { confirmation, consent: true };
function req(
  token?: string,
  body: unknown = consent,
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
async function identity(google = true) {
  assert.equal(process.env.FIREBASE_PROJECT_ID, "demo-burhan");
  assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9099");
  const unique = crypto.randomUUID(),
    email = unique + "@example.test";
  // Official Auth Emulator IdP contract. This is not real Google OAuth.
  const r = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:" +
      (google ? "signInWithIdp" : "signUp") +
      "?key=demo-emulator-key",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        google
          ? {
              requestUri: "http://localhost",
              postBody: new URLSearchParams({
                providerId: "google.com",
                id_token: JSON.stringify({
                  sub: unique,
                  email,
                  email_verified: true,
                  name: "Emulator deletion candidate",
                }),
              }).toString(),
              returnSecureToken: true,
            }
          : {
              email,
              password: "Emulator-only-pass1!",
              returnSecureToken: true,
            },
      ),
    },
  );
  assert.equal(r.status, 200);
  const result = await r.json();
  assert.ok(result.idToken);
  assert.ok(result.localId);
  const a = { token: result.idToken as string, uid: result.localId as string };
  assert.equal(
    (await profile(req(a.token, undefined, "GET", "profile"))).status,
    200,
  );
  return a;
}
const state = async (uid: string) => {
  const { db } = adminServices();
  const [p, a, j] = await Promise.all([
    db.doc("users/" + uid).get(),
    db.collection("users/" + uid + "/attempts").get(),
    db.doc("accountDeletions/" + uid).get(),
  ]);
  return {
    profile: p.exists,
    attempts: a.docs.map((d) => ({ id: d.id, data: d.data() })),
    journal: j.data(),
  };
};
async function seed(uid: string, count: number) {
  const { db } = adminServices(),
    batch = db.batch();
  for (let i = 0; i < count; i++)
    batch.set(db.doc(`users/${uid}/attempts/opaque-${i}`), {
      ownerUid: uid,
      payloadJson: "s".repeat(180000),
    });
  await batch.commit();
}
function fixtures(): {
  kind: AttemptKind;
  id: string;
  payload: unknown;
  expectedRevision: number;
}[] {
  const at = new Date().toISOString(),
    id = () => crypto.randomUUID();
  const classic = createSession();
  const payloads: Record<AttemptKind, unknown> = {
    project: completedProject(id()),
    uiux: completedUiux(id()),
    soc: socCompleted(id()),
    "english-four-skills": completedFour(id()),
    web: createAssessment(webTask, starterArtifact, id(), at),
    english: createAssessment(englishTask, emptyEmail, id(), at),
    data: createAssessment(dataTask, emptyData, id(), at),
    "marketing-adaptive": newAttempt({ caseId: "riwaq", version: 1 }, id(), at),
    "marketing-classic": classic,
  };
  return kinds.map((kind) => ({
    kind,
    payload: payloads[kind],
    id:
      kind === "marketing-classic"
        ? "classic-" +
          createHash("sha256").update(JSON.stringify(classic)).digest("hex")
        : (payloads[kind] as { id: string }).id,
    expectedRevision: 0,
  }));
}

test("deletion: strict consent, target injection, missing/forged auth; live kill switch does not touch data", async () => {
  const a = await identity(),
    b = await identity(),
    before = await state(b.uid);
  assert.equal((await remove(req())).status, 401);
  assert.equal((await remove(req("forged"))).status, 401);
  for (const body of [
    {},
    { confirmation },
    { ...consent, consent: false },
    { ...consent, confirmation: "delete" },
    { ...consent, uid: b.uid },
    { ...consent, ownerUid: b.uid },
  ])
    assert.equal((await remove(req(a.token, body))).status, 400);
  process.env.ACCOUNT_DELETION_ENABLED = "false";
  try {
    assert.equal((await remove(req(a.token))).status, 503);
    assert.equal(
      (await (await status(req(a.token, undefined, "GET"))).json()).enabled,
      false,
    );
  } finally {
    delete process.env.ACCOUNT_DELETION_ENABLED;
  }
  assert.equal((await state(a.uid)).journal, undefined);
  assert.deepEqual(await state(b.uid), before);
  assert.ok(await adminServices().auth.getUser(b.uid));
});
test("deletion: password, custom, old, expired, revoked and disabled credentials rejected", async () => {
  const a = await identity(),
    password = await identity(false),
    { auth } = adminServices();
  assert.equal((await remove(req(password.token))).status, 401);
  const custom = await auth.createCustomToken(a.uid);
  const exchange = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=demo-emulator-key",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: custom, returnSecureToken: true }),
    },
  );
  assert.equal(exchange.status, 200);
  assert.equal(
    (await remove(req((await exchange.json()).idToken))).status,
    401,
  );
  for (const offset of [301000, 3601000]) {
    const now = Date.now(),
      clock = mock.method(Date, "now", () => now + offset);
    try {
      assert.equal((await remove(req(a.token))).status, 401);
    } finally {
      clock.mock.restore();
    }
  }
  const disabled = await identity(),
    revoked = await identity();
  await auth.updateUser(disabled.uid, { disabled: true });
  assert.equal((await remove(req(disabled.token))).status, 401);
  await new Promise((r) => setTimeout(r, 1100));
  await auth.revokeRefreshTokens(revoked.uid);
  assert.equal((await remove(req(revoked.token))).status, 401);
  for (const x of [a, password, disabled, revoked]) {
    assert.equal((await state(x.uid)).journal, undefined);
    assert.equal((await state(x.uid)).profile, true);
  }
});
test("deletion: all nine formats/seven tracks round trip and reports survive for other owner; batching/resume freezes every write", async () => {
  const a = await identity(),
    b = await identity(),
    { auth } = adminServices(),
    all = fixtures();
  for (const user of [a, b])
    for (const f of all) {
      const r = await save(req(user.token, f, "POST", "attempts"));
      assert.equal(r.status, 200, f.kind + ":" + (await r.clone().text()));
      const record = (await r.json()).record;
      assert.deepEqual(JSON.parse(record.payloadJson), f.payload);
      assert.ok(cloudReport(record));
    }
  await seed(a.uid, 14); // 23 records, two durable batches, including max-size legacy opaque records.
  const other = await state(b.uid);
  assert.equal((await (await remove(req(a.token))).json()).status, "pending");
  const partial = await state(a.uid);
  assert.equal(partial.attempts.length, 3);
  assert.deepEqual(Object.keys(partial.journal!).sort(), [
    "phase",
    "startedAt",
  ]);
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
  assert.equal(
    (await save(req(a.token, all[0], "POST", "attempts"))).status,
    409,
  );
  assert.equal(
    (
      await removeAttempt(
        req(a.token, { revision: 1 }, "DELETE", "attempts/" + all[0].id),
        { params: Promise.resolve({ id: all[0].id }) },
      )
    ).status,
    409,
  );
  assert.equal((await (await remove(req(a.token))).json()).status, "deleted");
  assert.deepEqual(await state(a.uid), {
    profile: false,
    attempts: [],
    journal: undefined,
  });
  await assert.rejects(auth.getUser(a.uid), { code: "auth/user-not-found" });
  assert.equal((await remove(req(a.token))).status, 401); // no missing-identity token fallback
  assert.deepEqual(await state(b.uid), other);
  assert.ok(await auth.getUser(b.uid));
});
test("deletion: Firestore outage after fence preserves all data and resumes", async () => {
  const a = await identity();
  await seed(a.uid, 2);
  const { db } = adminServices(),
    original = db.runTransaction.bind(db);
  let calls = 0;
  const fault = mock.method(
    db,
    "runTransaction",
    async (...args: Parameters<typeof db.runTransaction>) => {
      if (++calls === 2) throw Error("injected outage");
      return original(...args);
    },
  );
  try {
    assert.equal((await remove(req(a.token))).status, 503);
  } finally {
    fault.mock.restore();
  }
  const s = await state(a.uid);
  assert.equal(s.attempts.length, 2);
  assert.equal(s.journal?.phase, "attempts");
  assert.equal(s.profile, true);
  assert.equal((await (await remove(req(a.token))).json()).status, "deleted");
});
test("deletion: Auth outage retains fence without profile resurrection; retry finishes", async () => {
  const a = await identity();
  await seed(a.uid, 1);
  const { auth } = adminServices(),
    fault = mock.method(auth, "deleteUser", async () => {
      throw Error("injected Auth outage");
    });
  try {
    assert.equal((await remove(req(a.token))).status, 503);
  } finally {
    fault.mock.restore();
  }
  assert.deepEqual(await state(a.uid), {
    profile: false,
    attempts: [],
    journal: {
      phase: "auth",
      startedAt: (await state(a.uid)).journal!.startedAt,
    },
  });
  assert.equal(
    (await profile(req(a.token, undefined, "GET", "profile"))).status,
    409,
  );
  assert.equal((await (await remove(req(a.token))).json()).status, "deleted");
});
test("deletion: post-Auth cleanup outage is not success; exact operation recovery cannot unlock another identity", async () => {
  const a = await identity(),
    b = await identity(),
    { db, auth } = adminServices(),
    original = db.runTransaction.bind(db);
  let calls = 0;
  const fault = mock.method(
    db,
    "runTransaction",
    async (...args: Parameters<typeof db.runTransaction>) => {
      if (++calls === 3) throw Error("injected cleanup outage");
      return original(...args);
    },
  );
  try {
    assert.equal((await remove(req(a.token))).status, 503);
  } finally {
    fault.mock.restore();
  }
  await assert.rejects(auth.getUser(a.uid), { code: "auth/user-not-found" });
  const at = (await state(a.uid)).journal!.startedAt;
  assert.equal((await remove(req(a.token))).status, 401);
  assert.equal(
    (await recoverCompletedDeletion(a.uid, at)).status,
    "cleanup-required",
  );
  assert.ok((await state(a.uid)).journal);
  await assert.rejects(recoverCompletedDeletion(b.uid, at, true), {
    code: "identity-still-exists",
  });
  await assert.rejects(
    recoverCompletedDeletion(a.uid, "2000-01-01T00:00:00.000Z", true),
    { code: "deletion-operation-mismatch" },
  );
  await assert.rejects(recoverCompletedDeletion("../" + b.uid, at, true));
  await db
    .doc("users/" + a.uid + "/attempts/unexpected")
    .set({ synthetic: true });
  await assert.rejects(recoverCompletedDeletion(a.uid, at, true), {
    code: "account-data-remains",
  });
  // Only test-injected residual record is removed by the fixture, never by recovery.
  await db.doc("users/" + a.uid + "/attempts/unexpected").delete();
  assert.equal(
    (await recoverCompletedDeletion(a.uid, at, true)).status,
    "deleted",
  );
  assert.equal((await state(a.uid)).journal, undefined);
  assert.equal((await state(b.uid)).profile, true);
});
test("deletion: held concurrent requests and an already-authorized delayed write never resurrect data", async () => {
  const a = await identity(),
    { db, auth } = adminServices(),
    original = auth.deleteUser.bind(auth);
  let entered!: () => void, release!: () => void;
  const enteredPromise = new Promise<void>((r) => (entered = r)),
    gate = new Promise<void>((r) => (release = r));
  const hold = mock.method(auth, "deleteUser", async (uid: string) => {
    entered();
    await gate;
    return original(uid);
  });
  const first = remove(req(a.token));
  await enteredPromise;
  assert.equal(
    (await profile(req(a.token, undefined, "GET", "profile"))).status,
    409,
  );
  const second = remove(req(a.token));
  release();
  const responses = await Promise.all([first, second]);
  hold.mock.restore();
  assert.ok(responses.some((r) => r.status === 200));
  assert.ok(responses.every((r) => [200, 401, 503].includes(r.status)));
  await assert.rejects(
    db.runTransaction(async (t) => {
      await writableAccount(t, db, a.uid);
      t.set(db.doc("users/" + a.uid), { uid: a.uid });
    }),
    { code: "unauthenticated" },
  );
  assert.deepEqual(await state(a.uid), {
    profile: false,
    attempts: [],
    journal: undefined,
  });
});
test("deletion: malformed/unknown journal fails closed without removing guard", async () => {
  const a = await identity(),
    { db } = adminServices();
  await db
    .doc("accountDeletions/" + a.uid)
    .set({ phase: "unexpected", startedAt: new Date().toISOString() });
  assert.equal((await remove(req(a.token))).status, 503);
  assert.equal((await state(a.uid)).profile, true);
  assert.ok((await state(a.uid)).journal);
});
