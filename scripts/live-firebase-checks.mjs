// Explicit, bounded live acceptance. Never part of npm test or CI.
// Input is one JSON line on stdin; credentials/tokens are never written to reports.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { createInterface } from "node:readline";
import { writeFile } from "node:fs/promises";
import { initializeApp, cert, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { request } from "@playwright/test";

const require = createRequire(import.meta.url);
const cliAuth = require("firebase-tools/lib/auth");
const { Client } = require("firebase-tools/lib/apiv2");
const { createAssessment } = require("../src/lib/assessment/attempt.ts");
const { dataTask, emptyData } = require("../src/lib/data-task/task.ts");
const { cloudReport, recordSchema } = require("../src/lib/cloud/codec.ts");
const project = "burhan-skills";
const origin =
  "https://burhan-app-git-codex-firebase-auth-persistence-ammar-aikan.vercel.app";
const checks = [];
const created = [];
const attemptId = randomUUID();
const directId = randomUUID();
let stage = "input validation";
let api, ownerApp, signingApp, ownerAuth, firestore;
const report = {
  project,
  origin,
  mode: "live Firebase; two temporary synthetic identities, not Google OAuth",
  startedAt: new Date().toISOString(),
  checks,
  cleanupVerified: false,
};

function passed(name) {
  checks.push({ name, passed: true });
}
async function app(path, token, method = "GET", body) {
  const response = await api.fetch("/api/account/" + path, {
    method,
    headers: token ? { Authorization: "Bearer " + token } : {},
    ...(body === undefined ? {} : { data: body }),
  });
  assert.ok(response.headers()["cache-control"]?.includes("no-store"));
  return response;
}
async function status(response, expected) {
  assert.equal(response.status(), expected);
  return response;
}
function docPath(uid, suffix = "") {
  assert.ok(
    created.includes(uid),
    "Only identities created in this run are in scope",
  );
  return (
    "/v1/projects/" +
    project +
    "/databases/(default)/documents/users/" +
    uid +
    suffix
  );
}
async function firestoreStatus(
  uid,
  suffix,
  token,
  expected,
  method = "GET",
  body,
) {
  const response = await api.fetch(
    "https://firestore.googleapis.com" + docPath(uid, suffix),
    {
      method,
      headers: token ? { Authorization: "Bearer " + token } : {},
      ...(body === undefined ? {} : { data: body }),
    },
  );
  assert.equal(response.status(), expected);
}
async function cleanup() {
  // Cleanup is restricted to fresh random UIDs and the two exact test attempt IDs.
  // It never lists, deletes, or alters a real user's namespace.
  for (const uid of created) {
    for (const id of [attemptId, directId]) {
      try {
        await firestore.delete(docPath(uid, "/attempts/" + id));
      } catch (error) {
        if (error.status !== 404 && !/HTTP Error: 404/.test(error.message))
          throw error;
      }
    }
    try {
      await firestore.delete(docPath(uid));
    } catch (error) {
      if (error.status !== 404 && !/HTTP Error: 404/.test(error.message))
        throw error;
    }
    await ownerAuth.deleteUser(uid);
    await assert.rejects(ownerAuth.getUser(uid), {
      code: "auth/user-not-found",
    });
    try {
      await firestore.get(docPath(uid));
      throw new Error("Test profile still exists");
    } catch (error) {
      if (error.status !== 404 && !/HTTP Error: 404/.test(error.message))
        throw error;
    }
  }
  report.testIdentitiesCreated = created.length;
  report.cleanupVerified = true;
}

try {
  assert.equal(process.env.BURHAN_ALLOW_LIVE_QA, project);
  assert.ok(
    !process.env.FIREBASE_AUTH_EMULATOR_HOST &&
      !process.env.FIRESTORE_EMULATOR_HOST,
  );
  const input = createInterface({ input: process.stdin });
  let config;
  for await (const line of input) {
    config = JSON.parse(line);
    break;
  }
  input.close();
  assert.equal(config.credential.project_id, project);
  assert.equal(
    config.credential.client_email,
    "burhan-production-runtime@burhan-skills.iam.gserviceaccount.com",
  );
  assert.equal(typeof config.webApiKey, "string");
  assert.equal(typeof config.shareSecret, "string");
  const account = cliAuth
    .getAllAccounts()
    .find((a) => a.user.email === config.cliAccount);
  assert.ok(account);
  async function accessToken() {
    const token = await cliAuth.getAccessToken(
      account.tokens.refresh_token,
      account.tokens.scopes || [],
    );
    return { access_token: token.access_token, expires_in: 3600 };
  }
  ownerApp = initializeApp(
    { projectId: project, credential: { getAccessToken: accessToken } },
    "live-qa-owner",
  );
  ownerAuth = getAuth(ownerApp);
  signingApp = initializeApp(
    { projectId: project, credential: cert(config.credential) },
    "live-qa-signing",
  );
  const cliToken = await accessToken();
  firestore = new Client({
    urlPrefix: "https://firestore.googleapis.com",
    auth: false,
  });
  const rawFirestore = firestore;
  firestore = {
    get: (path) =>
      rawFirestore.get(path, {
        headers: { Authorization: "Bearer " + cliToken.access_token },
      }),
    delete: (path) =>
      rawFirestore.delete(path, {
        headers: { Authorization: "Bearer " + cliToken.access_token },
      }),
  };
  api = await request.newContext({ baseURL: origin });
  await api.get("/?_vercel_share=" + encodeURIComponent(config.shareSecret));
  stage = "create and authenticate two synthetic test identities";
  const identities = [];
  const identity = new Client({
    urlPrefix: "https://identitytoolkit.googleapis.com",
    auth: false,
  });
  for (let index = 0; index < 2; index++) {
    const uid = "qa-burhan-" + randomUUID();
    await ownerAuth.createUser({
      uid,
      displayName: "BURHAN temporary live QA",
    });
    created.push(uid);
    const customToken = await getAuth(signingApp).createCustomToken(uid);
    const response = await identity.post(
      "/v1/accounts:signInWithCustomToken",
      {
        token: customToken,
        returnSecureToken: true,
      },
      { queryParams: { key: config.webApiKey } },
    );
    assert.ok(response.body.idToken);
    assert.equal(
      JSON.parse(
        Buffer.from(
          response.body.idToken.split(".")[1],
          "base64url",
        ).toString(),
      ).sub,
      uid,
    );
    identities.push({ uid, token: response.body.idToken });
  }
  config.credential = undefined;
  const [a, b] = identities;
  passed(stage);
  stage = "unauthenticated and forged token rejection";
  for (const token of [undefined, "invalid.token.value"]) {
    const response = await status(await app("attempts", token), 401);
    assert.deepEqual(await response.json(), { error: "unauthenticated" });
  }
  passed(stage);
  stage = "profiles derive UID from verified tokens";
  for (const user of identities) {
    const profile = await (
      await status(await app("profile", user.token), 200)
    ).json();
    assert.equal(profile.uid, user.uid);
  }
  passed(stage);
  stage =
    "Production runtime credential can verify revocation and transact on synthetic profile";
  assert.equal(
    (await getAuth(signingApp).verifyIdToken(a.token, true)).uid,
    a.uid,
  );
  const productionDb = getFirestore(signingApp);
  const syntheticProfile = productionDb.doc("users/" + a.uid);
  await productionDb.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(syntheticProfile);
    assert.equal(snapshot.data().uid, a.uid);
    transaction.set(syntheticProfile, snapshot.data());
  });
  passed(stage);
  stage =
    "preference grants no authorization and protected role fields are rejected";
  await status(
    await app("profile", b.token, "PATCH", {
      preference: "company-representative",
    }),
    200,
  );
  await status(
    await app("profile", b.token, "PATCH", {
      preference: "company-representative",
      role: "admin",
    }),
    400,
  );
  passed(stage);
  const payload = createAssessment(
    dataTask,
    emptyData,
    attemptId,
    new Date().toISOString(),
  );
  const body = { id: attemptId, kind: "data", payload, expectedRevision: 0 };
  stage = "live save and server-owned UID, timestamps and revision";
  const first = await (
    await status(await app("attempts", a.token, "POST", body), 200)
  ).json();
  recordSchema.parse(first.record);
  assert.equal(first.record.ownerUid, a.uid);
  assert.equal(first.record.revision, 1);
  assert.deepEqual(JSON.parse(first.record.payloadJson), payload);
  passed(stage);
  stage = "other user cannot read, list or delete first user's attempt";
  await status(await app("attempts/" + attemptId, b.token), 404);
  await status(
    await app("attempts/" + attemptId, b.token, "DELETE", { revision: 1 }),
    404,
  );
  assert.equal(
    (await (await status(await app("attempts", b.token), 200)).json()).items
      .length,
    0,
  );
  passed(stage);
  stage = "repeat save is idempotent";
  const repeat = await (
    await status(await app("attempts", a.token, "POST", body), 200)
  ).json();
  assert.equal(repeat.unchanged, true);
  assert.equal(repeat.record.revision, 1);
  passed(stage);
  stage =
    "stale revision conflicts, explicit update and JSON report/restore round trip";
  const changed = {
    ...payload,
    rationale:
      "بيانات اصطناعية لفحص الحفظ الحي وعزل المستخدمين دون أي معلومات شخصية.",
  };
  await status(
    await app("attempts", a.token, "POST", { ...body, payload: changed }),
    409,
  );
  const updated = await (
    await status(
      await app("attempts", a.token, "POST", {
        ...body,
        payload: changed,
        expectedRevision: 1,
      }),
      200,
    )
  ).json();
  assert.equal(updated.record.revision, 2);
  const restored = await (
    await status(await app("attempts/" + attemptId, a.token), 200)
  ).json();
  assert.deepEqual(JSON.parse(restored.record.payloadJson), changed);
  const exported = JSON.parse(JSON.stringify(cloudReport(restored.record)));
  assert.equal(exported.cloudRevision, 2);
  assert.ok(exported.notice);
  passed(stage);
  stage = "protected ownership, task schema and request size limits";
  await status(
    await app("attempts", a.token, "POST", { ...body, ownerUid: b.uid }),
    400,
  );
  await status(
    await app("attempts", a.token, "POST", {
      ...body,
      payload: { ...payload, taskVersion: 999 },
    }),
    400,
  );
  await status(
    await app("attempts", a.token, "POST", {
      ...body,
      payload: { large: "x".repeat(190000) },
    }),
    400,
  );
  await status(
    await app("attempts", a.token, "POST", {
      ...body,
      payload: { large: "x".repeat(231000) },
    }),
    413,
  );
  passed(stage);
  stage = "same attempt ID is independently namespaced by verified user";
  const ownB = await (
    await status(await app("attempts", b.token, "POST", body), 200)
  ).json();
  assert.equal(ownB.record.ownerUid, b.uid);
  assert.equal(ownB.record.revision, 1);
  const stillA = await (
    await status(await app("attempts/" + attemptId, a.token), 200)
  ).json();
  assert.deepEqual(JSON.parse(stillA.record.payloadJson), changed);
  passed(stage);
  stage = "live Rules allow only owner reads and private lists";
  await firestoreStatus(a.uid, "", a.token, 200);
  await firestoreStatus(a.uid, "/attempts/" + attemptId, a.token, 200);
  await firestoreStatus(a.uid, "/attempts", a.token, 200);
  for (const token of [undefined, b.token]) {
    await firestoreStatus(a.uid, "", token, 403);
    await firestoreStatus(a.uid, "/attempts/" + attemptId, token, 403);
    await firestoreStatus(a.uid, "/attempts", token, 403);
  }
  passed(stage);
  stage = "live Rules deny owner and other-user direct writes/deletes";
  for (const token of [a.token, b.token]) {
    await firestoreStatus(
      a.uid,
      "/attempts/" + attemptId,
      token,
      403,
      "PATCH",
      { fields: { ownerUid: { stringValue: b.uid } } },
    );
    await firestoreStatus(a.uid, "/attempts/" + directId, token, 403, "PATCH", {
      fields: { ownerUid: { stringValue: a.uid } },
    });
    await firestoreStatus(
      a.uid,
      "/attempts/" + attemptId,
      token,
      403,
      "DELETE",
    );
    await firestoreStatus(a.uid, "", token, 403, "PATCH", {
      fields: { role: { stringValue: "admin" } },
    });
  }
  passed(stage);
  stage =
    "stale delete conflicts; owner delete removes attempt and derived report source";
  await status(
    await app("attempts/" + attemptId, a.token, "DELETE", { revision: 1 }),
    409,
  );
  await status(
    await app("attempts/" + attemptId, a.token, "DELETE", { revision: 2 }),
    200,
  );
  await status(await app("attempts/" + attemptId, a.token), 404);
  assert.equal(
    (await (await status(await app("attempts", a.token), 200)).json()).items
      .length,
    0,
  );
  await status(
    await app("attempts/" + attemptId, b.token, "DELETE", { revision: 1 }),
    200,
  );
  passed(stage);
  stage = "revoked Firebase ID token rejected by hosted API";
  await new Promise((resolve) => setTimeout(resolve, 1500));
  await ownerAuth.revokeRefreshTokens(b.uid);
  await status(await app("attempts", b.token), 401);
  await status(await app("attempts", a.token), 200);
  passed(stage);
  stage = "disabled Firebase user rejected by hosted API";
  await ownerAuth.updateUser(a.uid, { disabled: true });
  await status(await app("profile", a.token), 401);
  passed(stage);
  report.passed = true;
} catch (error) {
  report.passed = false;
  report.failure = { stage, code: error.code ?? "request-failed" };
  process.exitCode = 1;
} finally {
  try {
    if (ownerAuth && firestore) await cleanup();
  } catch {
    report.cleanupVerified = false;
    report.cleanupFailed = true;
    process.exitCode = 1;
  }
  await api?.dispose();
  if (ownerApp) await deleteApp(ownerApp);
  if (signingApp) await deleteApp(signingApp);
  report.finishedAt = new Date().toISOString();
  if (process.env.BURHAN_LIVE_REPORT)
    await writeFile(
      process.env.BURHAN_LIVE_REPORT,
      JSON.stringify(report, null, 2),
    );
  console.log(
    JSON.stringify({
      project,
      mode: report.mode,
      passed: report.passed,
      groupsPassed: checks.length,
      cleanupVerified: report.cleanupVerified,
      failure: report.failure,
    }),
  );
}
